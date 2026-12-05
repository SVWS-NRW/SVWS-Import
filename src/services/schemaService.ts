import { createEinmalClient } from './apiClient'
import type { SchuleStammdaten } from '@/models/Schule'
import { SCHEMA_ADMIN, type BenutzerKennwort, type OperationResponse } from '@/models/StatistikImport'

/**
 * Aufrufe zum Anlegen und Initialisieren eines neuen Schemas.
 *
 * Die Zugangsdaten werden bei jedem Aufruf übergeben und nur für diesen Aufruf in einem eigenen
 * Client verwendet. Sie werden weder im Store noch im Browser gespeichert (ADR 0011, ADR 0017).
 */

/** Das Anlegen eines Schemas legt alle Tabellen an und kann einige Minuten dauern */
const ANLEGEN_TIMEOUT = 10 * 60 * 1000

/**
 * Prüft, ob ein Schema existiert. Der Aufruf braucht root-Rechte auf der Datenbank und prüft damit
 * zugleich den root-Zugang (403 bei fehlenden Rechten, 401 bei falschem Kennwort).
 */
export async function existiertSchema(baseUrl: string, root: BenutzerKennwort, schema: string): Promise<boolean> {
  const client = createEinmalClient(baseUrl, root.user, root.password)
  const response = await client.get<boolean>(`/api/schema/root/exists/${encodeURIComponent(schema)}`)
  return response.data === true
}

/** Legt ein Schema der aktuellen Revision mit eigenem Datenbankbenutzer an */
export async function legeSchemaAn(
  baseUrl: string,
  root: BenutzerKennwort,
  schema: string,
  schemaBenutzer: BenutzerKennwort,
): Promise<OperationResponse> {
  const client = createEinmalClient(baseUrl, root.user, root.password, ANLEGEN_TIMEOUT)
  const response = await client.post<OperationResponse>(`/api/schema/root/create/${encodeURIComponent(schema)}`, schemaBenutzer)
  return { success: response.data?.success === true, log: Array.isArray(response.data?.log) ? response.data.log : [] }
}

/**
 * Legt die Schule mit der Schulnummer aus dem Katalog der Schulen an. In einem neuen Schema gibt es
 * nur den SVWS-Benutzer „Admin“ ohne Kennwort; mit ihm wird initialisiert.
 */
export async function initialisiereSchule(baseUrl: string, schema: string, schulnummer: number): Promise<SchuleStammdaten> {
  const client = createEinmalClient(baseUrl, SCHEMA_ADMIN, '')
  const response = await client.post<SchuleStammdaten>(`/db/${encodeURIComponent(schema)}/schule/init/${schulnummer}`)
  return response.data
}

/** Setzt das Kennwort des noch kennwortlosen SVWS-Benutzers „Admin“ im neuen Schema */
export async function setzeAdminKennwort(baseUrl: string, schema: string, kennwort: string): Promise<void> {
  const client = createEinmalClient(baseUrl, SCHEMA_ADMIN, '')
  const db = `/db/${encodeURIComponent(schema)}`
  const benutzer = await client.get<{ id: number }>(`${db}/benutzer/angemeldet/daten`)
  // Der Server erwartet das Kennwort als JSON-String
  await client.post(`${db}/benutzer/${benutzer.data.id}/password`, JSON.stringify(kennwort))
}
