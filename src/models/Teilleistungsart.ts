/** Grenzen des SVWS-Servers */
export const TEILLEISTUNGSART_MAX_LAENGE = 50
/** Sortierung, die gilt, wenn keine angegeben ist (wie bei anderen Katalogen des Servers) */
export const TEILLEISTUNGSART_STANDARD_SORTIERUNG = 32000

export interface Teilleistungsart {
  id: number
  bezeichnung: string
  sortierung: number
  istSichtbar: boolean
  /** Verwendete Teilleistungsarten kann der Server nicht löschen */
  referenziertInAnderenTabellen?: boolean
}

export type TeilleistungsartDaten = Pick<Teilleistungsart, 'bezeichnung' | 'sortierung' | 'istSichtbar'>

export interface TeilleistungsartImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  /** Schon im Katalog der Schule, wird nicht gesendet */
  _vorhanden: boolean
  bezeichnung: string
  /** leer = Standardsortierung */
  sortierung: string
  /** J/N, leer = sichtbar */
  sichtbar: string
}
