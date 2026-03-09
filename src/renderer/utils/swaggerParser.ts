import { OpenAPISpec, ParsedTagGroup, ParsedEndpoint, HttpMethod, ServiceItem } from '@/types/swagger'

const HTTP_METHODS: HttpMethod[] = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head']

/**
 * Fetch OpenAPI spec via our local proxy server to avoid CORS issues.
 * Retries multiple common TROMBONE API documentation paths.
 */
export async function fetchSwaggerSpec(baseUrl: string, serviceName: string): Promise<OpenAPISpec> {
    const cleanBaseUrl = baseUrl.replace(/\/$/, '')
    const serviceRoot = serviceName ? `${cleanBaseUrl}/${serviceName}` : cleanBaseUrl

    const pathsToTry = [
        '/api/v3/api-docs',
        '/v3/api-docs',
        '/api/v2/api-docs',
        '/v2/api-docs',
        '/api/v1/v3/api-docs',
        '/api/v1/v2/api-docs',
        '/api/v1/api-docs',
        '/api-docs',
        '/v1/api-docs'
    ]

    let lastError: Error | null = null

    for (const path of pathsToTry) {
        let targetUrl = `${serviceRoot}${path}`
        targetUrl = targetUrl.replace(/\/api\/\/api\//g, '/api/')
        targetUrl = targetUrl.replace(/\/api\/api\//g, '/api/')

        const proxyUrl = `http://127.0.0.1:3002/proxy/swagger?url=${encodeURIComponent(targetUrl)}`

        console.log(`[SwaggerParser] Trying fetch for ${serviceName} at: ${targetUrl}`);

        try {
            const response = await fetch(proxyUrl)
            if (response.ok) {
                const spec = await response.json() as OpenAPISpec
                const hasOpenapi = spec && (spec.openapi || spec.swagger)
                const hasContent = spec && (spec.info || spec.paths)
                if (hasOpenapi && hasContent) {
                    if (!spec.info) {
                        spec.info = { title: serviceName || 'Unknown API', version: '1.0.0' }
                    } else if (!spec.info.title) {
                        spec.info.title = serviceName || 'Unknown API'
                    }
                    console.log(`[SwaggerParser] Successfully fetched spec for ${serviceName} at ${path}`);
                    return spec
                } else {
                    console.warn(`[SwaggerParser] Received invalid or partial OpenAPI JSON at ${path}`);
                    lastError = new Error(`Invalid OpenAPI spec format at ${path}`)
                    continue;
                }
            }
            const errBody = await response.json().catch(() => null)
            lastError = new Error(errBody?.error || `HTTP ${response.status} at ${path}`)
        } catch (e: unknown) {
            console.warn(`[SwaggerParser] Error fetching ${path} for ${serviceName}:`, e);
            lastError = e instanceof Error ? e : new Error(String(e))
        }
    }

    throw lastError || new Error(`Failed to fetch swagger spec for ${serviceName}`)
}

/**
 * Parse an OpenAPISpec into tag-grouped endpoint arrays.
 */
export function parseSpecToTagGroups(spec: OpenAPISpec): ParsedTagGroup[] {
    const groupMap = new Map<string, ParsedTagGroup>()

    if (spec?.tags && Array.isArray(spec.tags)) {
        for (const tag of spec.tags) {
            if (tag?.name) {
                groupMap.set(tag.name, { tag: tag.name, description: tag.description, endpoints: [] })
            }
        }
    }

    const paths = spec?.paths || {}
    for (const [pathKey, pathItem] of Object.entries(paths)) {
        if (!pathItem) continue
        for (const method of HTTP_METHODS) {
            const operation = (pathItem as Record<string, unknown>)[method]
            if (!operation) continue

            const tags = (operation.tags as string[])?.length ? (operation.tags as string[]) : ['기타']
            const endpoint: ParsedEndpoint = { method: method as HttpMethod, path: pathKey, operation }

            for (const tag of tags) {
                if (!groupMap.has(tag)) {
                    groupMap.set(tag, { tag, endpoints: [] })
                }
                groupMap.get(tag)!.endpoints.push(endpoint)
            }
        }
    }

    return Array.from(groupMap.values()).filter((g) => g.endpoints.length > 0)
}

export function resolveRef(spec: OpenAPISpec, ref: string): object | null {
    if (!ref.startsWith('#/')) return null
    const parts = ref.slice(2).split('/')
    let current: unknown = spec
    for (const part of parts) {
        if (current && typeof current === 'object' && part in (current as object)) {
            current = (current as Record<string, unknown>)[part]
        } else {
            return null
        }
    }
    return current as object
}

export function schemaToString(schema: unknown, spec: OpenAPISpec, depth = 0): string {
    if (!schema || typeof schema !== 'object') return 'unknown'
    const s = schema as Record<string, unknown>

    if (s['$ref']) {
        const resolved = resolveRef(spec, s['$ref'] as string)
        if (resolved) return schemaToString(resolved, spec, depth)
        return (s['$ref'] as string).split('/').pop() ?? 'unknown'
    }

    if (s['type'] === 'array') {
        const items = s['items'] ? schemaToString(s['items'], spec, depth) : 'any'
        return `${items}[]`
    }

    if (s['type'] === 'object' || s['properties']) {
        if (depth > 2) return '{...}'
        const props = s['properties'] as Record<string, unknown> | undefined
        if (!props) return 'object'
        const lines = Object.entries(props).map(
            ([k, v]) => `  ${'  '.repeat(depth)}${k}: ${schemaToString(v, spec, depth + 1)}`
        )
        return `{\n${lines.join(',\n')}\n${'  '.repeat(depth)}}`
    }

    const type = (s['type'] as string) ?? 'any'
    const format = s['format'] ? `<${s['format']}>` : ''
    return `${type}${format}`
}

export async function fetchMultipleSpecs(services: ServiceItem[]): Promise<OpenAPISpec> {
    const specs = await Promise.all(
        services.map(s => fetchSwaggerSpec(s.baseUrl, s.name))
    )
    return mergeSpecs(specs, services.map(s => s.name))
}

export function mergeSpecs(specs: OpenAPISpec[], serviceNames: string[]): OpenAPISpec {
    if (specs.length === 0) throw new Error('No specs to merge')
    if (specs.length === 1) return specs[0]

    const merged: OpenAPISpec = {
        openapi: specs[0].openapi,
        info: {
            title: 'Merged API Documentation',
            version: '1.0.0',
            description: `Merged documentation for: ${serviceNames.join(', ')}`
        },
        paths: {},
        components: { schemas: {} },
        tags: []
    }

    specs.forEach((spec, idx) => {
        const prefix = serviceNames[idx]
        if (spec.tags) {
            spec.tags.forEach(tag => {
                merged.tags!.push({ ...tag, name: `${prefix}:${tag.name}` })
            })
        }
        const paths = spec?.paths || {}
        for (const [path, pathItem] of Object.entries(paths)) {
            if (!pathItem) continue
            const newPathItem = { ...pathItem }
            HTTP_METHODS.forEach(m => {
                const op = (newPathItem as Record<string, unknown>)[m]
                if (op && Array.isArray(op.tags)) {
                    (op as { tags: string[] }).tags = op.tags.map((t: string) => `${prefix}:${t}`)
                }
            })
            const finalPath = merged.paths[path] ? `/${prefix}${path}` : path
            merged.paths[finalPath] = newPathItem
        }
        if (spec.components?.schemas) {
            for (const [name, schema] of Object.entries(spec.components.schemas)) {
                const finalName = merged.components!.schemas![name] ? `${prefix}_${name}` : name
                merged.components!.schemas![finalName] = schema
            }
        }
    })

    return merged
}
