import axios, { type AxiosInstance } from 'axios'

let client: AxiosInstance | null = null
let rootClient: AxiosInstance | null = null

export interface ConnectionConfig {
  baseUrl: string
  schema: string
  username: string
  password: string
}

function applyInterceptors(instance: AxiosInstance, baseUrl: string): void {
  if (!import.meta.env.DEV) return
  instance.interceptors.request.use(cfg => {
    cfg.headers['X-Proxy-Target'] = baseUrl
    return cfg
  })
}

function serverBasis(baseUrl: string): string {
  return import.meta.env.DEV ? '/svws-proxy' : baseUrl
}

export function createApiClient(config: ConnectionConfig): AxiosInstance {
  const schemaBaseUrl = import.meta.env.DEV
    ? `/svws-proxy/db/${config.schema}`
    : `${config.baseUrl}/db/${config.schema}`

  const rootBaseUrl = serverBasis(config.baseUrl)

  const authHeader = `Basic ${btoa(`${config.username}:${config.password}`)}`

  client = axios.create({
    baseURL: schemaBaseUrl,
    headers: { 'Authorization': authHeader, 'Content-Type': 'application/json' },
    timeout: 30000,
  })
  applyInterceptors(client, config.baseUrl)

  rootClient = axios.create({
    baseURL: rootBaseUrl,
    headers: { 'Authorization': authHeader, 'Content-Type': 'application/json' },
    timeout: 30000,
  })
  applyInterceptors(rootClient, config.baseUrl)

  return client
}

export function getApiClient(): AxiosInstance {
  if (!client) throw new Error('API-Client nicht initialisiert. Bitte zuerst verbinden.')
  return client
}

/** Client für Endpunkte ohne /db/{schema}-Prefix (z.B. /types/allinone.json) */
export function getRootClient(): AxiosInstance {
  if (!rootClient) throw new Error('API-Client nicht initialisiert. Bitte zuerst verbinden.')
  return rootClient
}

export function destroyApiClient(): void {
  client = null
  rootClient = null
}

/**
 * Client für einen einzelnen Vorgang mit eigenen Zugangsdaten, z. B. dem root-Zugang der Datenbank
 * beim Anlegen eines Schemas. Er wird nirgends abgelegt: Die Zugangsdaten leben nur so lange wie
 * die zurückgegebene Instanz beim Aufrufer.
 */
export function createEinmalClient(baseUrl: string, username: string, password: string, timeout = 30000): AxiosInstance {
  const instance = axios.create({
    baseURL: serverBasis(baseUrl),
    headers: { 'Authorization': `Basic ${btoa(`${username}:${password}`)}`, 'Content-Type': 'application/json' },
    timeout,
  })
  applyInterceptors(instance, baseUrl)
  return instance
}
