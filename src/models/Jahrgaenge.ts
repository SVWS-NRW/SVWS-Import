import { parseJaNein } from '@/models/SchuelerLernabschnitt'

/** Request-Body für POST /jahrgaenge/create (JahrgangCreateRequest) */
export interface JahrgangCreateRequest {
  kuerzel: string
  bezeichnung: string
  kurzbezeichnung: string | null
  idJahrgangStatistik: number
  sortierung: number | null
  idSchulgliederung: number | null
  idFolgejahrgang: number | null
  idBildungsstufe: number | null
  anzahlRestabschnitte: number | null
  istSichtbar: boolean
  gueltigVon: number | null
  gueltigBis: number | null
}

/** Antwort von GET /jahrgaenge (JahrgangsDaten) */
export interface JahrgangDetails {
  id: number
  kuerzel: string
  kurzbezeichnung?: string | null
  bezeichnung: string | null
  idJahrgangStatistik?: number | null
  sortierung?: number | null
  idSchulgliederung?: number | null
  istSichtbar?: boolean
  /** Nicht Teil von JahrgangsDaten: wird von fetchJahrgaenge über idJahrgangStatistik aus dem ASD-Katalog ergänzt */
  kuerzelStatistik?: string | null
  [key: string]: unknown
}

export interface JahrgangImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  kuerzel: string
  kurzbezeichnung: string
  /** Kürzel des ASD-Jahrgangs (Statistik), wird über den Katalog in idJahrgangStatistik aufgelöst */
  kuerzelStatistik: string
  bezeichnung: string
  sortierung: string
  /** Kürzel der Schulgliederung, wird über den Katalog in idSchulgliederung aufgelöst */
  kuerzelSchulgliederung: string
  istSichtbar: string
  anzahlRestabschnitte: string
  idBildungsstufe: string
  idFolgejahrgang: string
  gueltigVon: string
  gueltigBis: string
}

/** Katalog-Lookups aus allinone.json: Kürzel → CoreType-ID */
export interface JahrgangAsdKataloge {
  jahrgaenge: Map<string, number>
  /** ID → Kürzel über alle Historien-Einträge, auch für nicht mehr aktuelle IDs */
  jahrgangKuerzelById: Map<number, string>
  schulgliederungen: Map<string, number>
  /** ASD-Kürzel → Bezeichnung des Jahrgangs laut Katalog */
  jahrgangTextByKuerzel: Map<string, string>
}

function parseIntOrNull(raw: string): number | null {
  const s = raw.trim()
  if (!s) return null
  const n = Number(s)
  return Number.isInteger(n) ? n : null
}

/** Liefert die Validierungsfehler einer Zeile; ohne Kataloge werden die Kürzel nicht aufgelöst. */
export function validateJahrgangRow(row: JahrgangImportRow, kataloge?: JahrgangAsdKataloge): string[] {
  const errors: string[] = []
  if (!row.kuerzel.trim()) errors.push('Kürzel fehlt')
  if (!row.bezeichnung.trim()) errors.push('Bezeichnung fehlt')
  if (row.kuerzel.trim().length > 20) errors.push('Kürzel länger als 20 Zeichen')
  if (row.bezeichnung.trim().length > 100) errors.push('Bezeichnung länger als 100 Zeichen')
  if (row.kurzbezeichnung.trim().length > 2) errors.push('Kurzbezeichnung länger als 2 Zeichen')
  const rest = parseIntOrNull(row.anzahlRestabschnitte)
  if (rest !== null && (rest < 0 || rest > 41)) errors.push('Restabschnitte muss zwischen 0 und 41 liegen')
  const asd = row.kuerzelStatistik.trim()
  if (!asd) errors.push('Statistik-Kürzel fehlt')
  else if (kataloge && !kataloge.jahrgaenge.has(asd)) errors.push(`Statistik-Kürzel "${asd}" ist kein gültiger ASD-Jahrgang`)
  if (row.istSichtbar.trim() && parseJaNein(row.istSichtbar) === null) errors.push(`Sichtbar „${row.istSichtbar.trim()}“ ist kein J/N-Wert`)
  const gl = row.kuerzelSchulgliederung.trim()
  if (gl && kataloge && !kataloge.schulgliederungen.has(gl)) errors.push(`Schulgliederung "${gl}" unbekannt`)
  for (const [field, label] of [
    ['sortierung', 'Sortierung'], ['anzahlRestabschnitte', 'Restabschnitte'], ['idBildungsstufe', 'Bildungsstufe'],
    ['idFolgejahrgang', 'Folgejahrgang'], ['gueltigVon', 'Gültig von'], ['gueltigBis', 'Gültig bis'],
  ] as const) {
    if (row[field].trim() && parseIntOrNull(row[field]) === null) errors.push(`${label} ist keine Zahl`)
  }
  return errors
}

export function jahrgangImportToApi(row: JahrgangImportRow, kataloge: JahrgangAsdKataloge): JahrgangCreateRequest {
  const idJahrgangStatistik = kataloge.jahrgaenge.get(row.kuerzelStatistik.trim())
  if (idJahrgangStatistik === undefined) throw new Error(`Statistik-Kürzel "${row.kuerzelStatistik}" ist kein gültiger ASD-Jahrgang`)
  const gl = row.kuerzelSchulgliederung.trim()
  return {
    kuerzel: row.kuerzel.trim(),
    bezeichnung: row.bezeichnung.trim(),
    kurzbezeichnung: row.kurzbezeichnung.trim() || null,
    idJahrgangStatistik,
    sortierung: parseIntOrNull(row.sortierung),
    idSchulgliederung: gl ? kataloge.schulgliederungen.get(gl) ?? null : null,
    idFolgejahrgang: parseIntOrNull(row.idFolgejahrgang),
    idBildungsstufe: parseIntOrNull(row.idBildungsstufe),
    anzahlRestabschnitte: parseIntOrNull(row.anzahlRestabschnitte),
    // Ohne Angabe sichtbar; unverständliche Werte meldet schon die Prüfung
    istSichtbar: parseJaNein(row.istSichtbar) ?? true,
    gueltigVon: parseIntOrNull(row.gueltigVon),
    gueltigBis: parseIntOrNull(row.gueltigBis),
  }
}

/**
 * Löst eine kommagetrennte Liste aus einer Importdatei zu Jahrgangs-IDs der Schule auf.
 * Kürzel (schulintern oder Statistik) haben Vorrang. Eine Zahl gilt nur dann als ID, wenn es
 * diese ID gibt und sie keine führende Null hat – „05“ ist immer ein Kürzel.
 */
export function resolveJahrgangListe(
  raw: string,
  jahrgaenge: JahrgangDetails[],
): { ids: number[]; unbekannt: string[] } {
  const ids = new Set<number>()
  const unbekannt: string[] = []
  for (const teil of raw.split(',').map(s => s.trim()).filter(Boolean)) {
    const gesucht = teil.toLowerCase()
    // Das schulinterne Kürzel geht dem Statistik-Kürzel vor, da letzteres mehrfach vorkommen kann
    const treffer =
      jahrgaenge.find(j => j.kuerzel?.toLowerCase() === gesucht) ??
      jahrgaenge.find(j => j.kuerzelStatistik?.toLowerCase() === gesucht) ??
      (/^[1-9]\d*$/.test(teil) ? jahrgaenge.find(j => j.id === Number(teil)) : undefined)
    if (treffer) ids.add(treffer.id)
    else unbekannt.push(teil)
  }
  return { ids: [...ids], unbekannt }
}
