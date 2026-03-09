import { ServiceItem } from '@/types/swagger'

const STORAGE_KEY = 'swagger-dash-services'
const VERSION_KEY = 'swagger-dash-services-version'
const SERVICES_VERSION = '6' // Increment when DEFAULT_SERVICES changes

const DEFAULT_BASE_URL = 'http://dev.console.trombone.okestro.cloud'

const DEFAULT_SERVICES: ServiceItem[] = [
    { id: 'def-auth', name: 'auth', baseUrl: DEFAULT_BASE_URL, label: 'Auth' },
    { id: 'def-common', name: 'common', baseUrl: DEFAULT_BASE_URL, label: 'Common' },
    { id: 'def-pipeline', name: 'pipeline', baseUrl: DEFAULT_BASE_URL, label: 'Pipeline' },
    { id: 'def-ppln-logging', name: 'ppln-logging', baseUrl: DEFAULT_BASE_URL, label: 'Pipeline Logging' },
    { id: 'def-workflow', name: 'workflow', baseUrl: DEFAULT_BASE_URL, label: 'Workflow' },
    { id: 'def-pms', name: 'pms', baseUrl: DEFAULT_BASE_URL, label: 'PMS' },
    { id: 'def-scheduler', name: 'scheduler', baseUrl: DEFAULT_BASE_URL, label: 'Scheduler' },
    { id: 'def-notificator', name: 'notificator', baseUrl: DEFAULT_BASE_URL, label: 'Notificator' },
    { id: 'def-react-app', name: 'react-app', baseUrl: DEFAULT_BASE_URL, label: 'React App' },
]

export function loadServices(): ServiceItem[] {
    try {
        const storedVersion = localStorage.getItem(VERSION_KEY)
        // If version mismatch, reset to defaults so new services are picked up automatically
        if (storedVersion !== SERVICES_VERSION) {
            localStorage.setItem(VERSION_KEY, SERVICES_VERSION)
            localStorage.removeItem(STORAGE_KEY)
            return DEFAULT_SERVICES
        }
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return DEFAULT_SERVICES
        return JSON.parse(raw) as ServiceItem[]
    } catch {
        return DEFAULT_SERVICES
    }
}

export function saveServices(services: ServiceItem[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(services))
}

export function addService(services: ServiceItem[], item: Omit<ServiceItem, 'id'>): ServiceItem[] {
    const newItem: ServiceItem = {
        ...item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    }
    const updated = [...services, newItem]
    saveServices(updated)
    return updated
}

export function removeService(services: ServiceItem[], id: string): ServiceItem[] {
    const updated = services.filter((s) => s.id !== id)
    saveServices(updated)
    return updated
}

export function updateService(services: ServiceItem[], id: string, patch: Partial<ServiceItem>): ServiceItem[] {
    const updated = services.map((s) => (s.id === id ? { ...s, ...patch } : s))
    saveServices(updated)
    return updated
}
