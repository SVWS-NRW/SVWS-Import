export interface AnkreuzkompetenzJahrgangszuordnung {
  id: number
  idAnkreuzkompetenz: number
  idJahrgang: number
}

export interface Ankreuzkompetenz {
  id: number
  idFach: number | null
  istASV: boolean
  schulgliederung: string | null
  floskelText: string
  abschnitt: number
  istAktiv: boolean
  istSichtbar: boolean
  fachSortierung: number
  sortierung: number
  referenziertInAnderenTabellen?: boolean
  jahrgaengezuordnung: AnkreuzkompetenzJahrgangszuordnung[]
}

export interface AnkreuzkompetenzImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  text: string
  /** Fach-Kürzel oder direkte ID */
  fach: string
  /** Kommagetrennte Jahrgangs-Kürzel (auch IDs), siehe resolveJahrgangListe */
  jahrgang: string
  /** 1=1.HJ, 2=2.HJ, 3=beide – Default 3 */
  abschnitt: string
  /** "true"/"false"/"1"/"0" – ob es ASV ist */
  istASV: string
  /** J/N, leer = ja */
  istAktiv: string
  /** J/N, leer = ja */
  istSichtbar: string
  /** Sortierung als Zahl-String, Default 32000 */
  sortierung: string
  /** Schulgliederung (optional, z. B. "A02") */
  schulgliederung: string
  [key: string]: unknown
}

export interface AnkreuzkompetenzCreatePayload {
  idFach: number | null
  istASV: boolean
  schulgliederung: string | null
  floskelText: string
  abschnitt: number
  istAktiv: boolean
  istSichtbar: boolean
  fachSortierung: number
  sortierung: number
}

export interface AnkreuzkompetenzJahrgangszuordnungPayload {
  idAnkreuzkompetenz: number
  idJahrgang: number
}

export const ABSCHNITT_LABELS: Record<number, string> = {
  0: 'beide',
  1: '1. Halbjahr',
  2: '2. Halbjahr',
}
