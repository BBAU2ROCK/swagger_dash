// OpenAPI 3.0 Type Definitions for Swagger Dash

export interface OpenAPISpec {
    openapi?: string
    swagger?: string        // Swagger 2.0 지원
    info?: {
        title: string
        description?: string
        version?: string
    }
    servers?: { url: string; description?: string }[]
    tags?: TagObject[]
    paths: Record<string, PathItem>
    components?: {
        schemas?: Record<string, SchemaObject>
        securitySchemes?: Record<string, SecuritySchemeObject>
    }
    security?: SecurityRequirement[]
}

export interface TagObject {
    name: string
    description?: string
}

export interface PathItem {
    get?: OperationObject
    post?: OperationObject
    put?: OperationObject
    delete?: OperationObject
    patch?: OperationObject
    options?: OperationObject
    head?: OperationObject
}

export type HttpMethod = 'get' | 'post' | 'put' | 'delete' | 'patch' | 'options' | 'head'

export interface OperationObject {
    tags?: string[]
    summary?: string
    description?: string
    operationId?: string
    parameters?: ParameterObject[]
    requestBody?: RequestBodyObject
    responses: Record<string, ResponseObject>
    security?: SecurityRequirement[]
    deprecated?: boolean
}

export interface ParameterObject {
    name: string
    in: 'query' | 'header' | 'path' | 'cookie'
    description?: string
    required?: boolean
    schema?: SchemaObject
}

export interface RequestBodyObject {
    description?: string
    content: Record<string, { schema?: SchemaObject }>
    required?: boolean
}

export interface ResponseObject {
    description?: string
    content?: Record<string, { schema?: SchemaObject }>
}

export interface SchemaObject {
    type?: string
    format?: string
    description?: string
    properties?: Record<string, SchemaObject>
    items?: SchemaObject
    $ref?: string
    required?: string[]
    enum?: string[]
    minimum?: number
    maximum?: number
    minLength?: number
    maxLength?: number
    default?: unknown
    allOf?: SchemaObject[]
    oneOf?: SchemaObject[]
    anyOf?: SchemaObject[]
}

export interface SecuritySchemeObject {
    type: string
    name?: string
    in?: string
    description?: string
}

export type SecurityRequirement = Record<string, string[]>

// App-level types
export interface ServiceItem {
    id: string
    name: string         // 서비스 경로명 (예: auth, user)
    baseUrl: string      // 베이스 URL
    label?: string       // 사용자 지정 표시 이름 (optional)
}

export interface ParsedTagGroup {
    tag: string
    description?: string
    endpoints: ParsedEndpoint[]
}

export interface ParsedEndpoint {
    method: HttpMethod
    path: string
    operation: OperationObject
}

export interface FetchSwaggerResult {
    success: boolean
    spec?: OpenAPISpec
    error?: string
}

export interface ExportResult {
    success: boolean
    filePath?: string
    reason?: string
}
