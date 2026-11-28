import { parseJaNein, jaNeinFehler } from '@/utils/jaNein'

export interface KlasseApiPayload {
  kuerzel: string
  beschreibung: string | null
  idSchuljahresabschnitt: number
  idJahrgang: number | null
  // Nur gesetzt, wenn die Datei einen Wert enthält; sonst gelten die Vorgaben des Servers
  parallelitaet?: string
  sortierung?: number
  teilstandort?: string
  noteneingabeGesperrt?: boolean
  verwendungAnkreuzkompetenzen?: boolean
  beginnSommersemester?: boolean
}

export interface KlasseDetails {
  id: number
  kuerzel: string
  kuerzelStatistik: string | null
  beschreibung: string | null
  [key: string]: unknown
}

export interface KlasseImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  kuerzel: string
  kuerzelStatistik: string
  beschreibung: string
  jahrgang: string
  idJahrgang: number | null
  folgeklasse: string
  klassenlehrer: string
  idKlassenlehrer: number | null
  orgForm: string
  klassenart: string
  gliederung: string
  fachklasse: string
  parallelitaet: string
  sortierung: string
  teilstandort: string
  noteneingabeGesperrt: string
  verwendungAnkreuzkompetenzen: string
  beginnSommersemester: string
  jahr: string
  abschnitt: string
}

/** Prüft die Angaben, für die der SVWS-Server feste Regeln hat; leere Werte sind erlaubt */
export function klasseWertFehler(row: KlasseImportRow): string[] {
  const errors = jaNeinFehler([
    [row.noteneingabeGesperrt, 'Noteneingabe gesperrt'],
    [row.verwendungAnkreuzkompetenzen, 'Ankreuzkompetenzen'],
    [row.beginnSommersemester, 'Beginn Sommersemester'],
  ])
  if (row.parallelitaet.trim() && !/^[A-Za-z]$/.test(row.parallelitaet.trim())) errors.push('Parallelität muss ein Buchstabe von A bis Z sein')
  if (row.sortierung.trim() && !/^\d+$/.test(row.sortierung.trim())) errors.push('Sortierung muss eine ganze Zahl ab 0 sein')
  if (row.teilstandort.trim() && row.teilstandort.trim().length !== 1) errors.push('Teilstandort muss aus genau einem Zeichen bestehen')
  return errors
}

export function klasseImportToApi(row: KlasseImportRow, idSchuljahresabschnitt: number): KlasseApiPayload {
  const payload: KlasseApiPayload = {
    kuerzel: row.kuerzel,
    beschreibung: row.beschreibung || null,
    idSchuljahresabschnitt,
    idJahrgang: row.idJahrgang,
  }
  if (row.parallelitaet.trim()) payload.parallelitaet = row.parallelitaet.trim().toUpperCase()
  if (row.sortierung.trim()) payload.sortierung = Number(row.sortierung.trim())
  if (row.teilstandort.trim()) payload.teilstandort = row.teilstandort.trim()
  for (const feld of ['noteneingabeGesperrt', 'verwendungAnkreuzkompetenzen', 'beginnSommersemester'] as const) {
    const wert = parseJaNein(row[feld])
    if (wert !== null) payload[feld] = wert
  }
  return payload
}
