/** Zuordnung von Importzeilen zu Schülern und Katalogeinträgen, gemeinsam für mehrere Importe */
import type { SchuelerListeEintrag } from '@/services/svwsService'
import { normalisiereDatum } from '@/utils/csvParser'

export const norm = (v: string | null | undefined) => (v ?? '').trim().toLowerCase()

// ── Schüler ──────────────────────────────────────────────────────────────────

function lookupKey(nachname: string, vorname: string, geburtsdatum: string): string {
  return `${norm(nachname)}||${norm(vorname)}||${geburtsdatum.trim()}`
}

export interface SchuelerVerzeichnis {
  nachName: Map<string, number[]>
  nachId: Map<number, SchuelerListeEintrag>
}

export function buildSchuelerVerzeichnis(liste: SchuelerListeEintrag[]): SchuelerVerzeichnis {
  const nachName = new Map<string, number[]>()
  const nachId = new Map<number, SchuelerListeEintrag>()
  for (const s of liste) {
    nachId.set(s.id, s)
    const key = lookupKey(s.nachname, s.vorname, s.geburtsdatum ? normalisiereDatum(s.geburtsdatum) : '')
    nachName.set(key, [...(nachName.get(key) ?? []), s.id])
  }
  return { nachName, nachId }
}

export interface SchuelerAbgleichZeile {
  schuelerId: string
  nachname: string
  vorname: string
  geburtsdatum: string
  _schuelerId: number | null
  /** mismatch: Schüler-ID gefunden, aber Name/Geburtsdatum passen nicht dazu */
  _lookupStatus: 'pending' | 'ok' | 'not_found' | 'ambiguous' | 'mismatch'
}

/**
 * Zuordnung über die Schüler-ID, falls angegeben. Angegebene Namen/Geburtsdatum müssen zum
 * Schüler mit dieser ID passen, damit ein Tippfehler in der ID nicht unbemerkt bleibt.
 */
function resolveSchueler(row: SchuelerAbgleichZeile, verzeichnis: SchuelerVerzeichnis): void {
  const raw = row.schuelerId.trim()
  if (raw) {
    const s = /^\d+$/.test(raw) ? verzeichnis.nachId.get(Number(raw)) : undefined
    if (!s) { row._lookupStatus = 'not_found'; row._schuelerId = null; return }
    const passt =
      (!row.nachname.trim()     || norm(row.nachname) === norm(s.nachname)) &&
      (!row.vorname.trim()      || norm(row.vorname)  === norm(s.vorname)) &&
      (!row.geburtsdatum.trim() || !s.geburtsdatum    || row.geburtsdatum.trim() === normalisiereDatum(s.geburtsdatum))
    row._lookupStatus = passt ? 'ok' : 'mismatch'
    row._schuelerId   = passt ? s.id : null
    return
  }
  const ids = verzeichnis.nachName.get(lookupKey(row.nachname, row.vorname, row.geburtsdatum))
  if (!ids || ids.length === 0) { row._lookupStatus = 'not_found'; row._schuelerId = null }
  else if (ids.length > 1)      { row._lookupStatus = 'ambiguous'; row._schuelerId = null }
  else                          { row._lookupStatus = 'ok';        row._schuelerId = ids[0] }
}

export interface FeldFehler {
  feld: string
  text: string
}

/** Prüft die Angaben zum Schüler und ordnet ihn zu; verzeichnis = null, solange nichts geladen ist */
export function pruefeSchueler(row: SchuelerAbgleichZeile, verzeichnis: SchuelerVerzeichnis | null): FeldFehler[] {
  const fehler: FeldFehler[] = []
  const mitId = !!row.schuelerId.trim()
  // Mit Schüler-ID sind Name und Geburtsdatum optional (dienen nur der Gegenprüfung)
  if (!mitId) {
    if (!row.nachname.trim())     fehler.push({ feld: 'nachname', text: 'Nachname des Schülers fehlt' })
    if (!row.vorname.trim())      fehler.push({ feld: 'vorname', text: 'Vorname des Schülers fehlt' })
    if (!row.geburtsdatum.trim()) fehler.push({ feld: 'geburtsdatum', text: 'Geburtsdatum des Schülers fehlt' })
  }
  if (!verzeichnis) {
    fehler.push({ feld: 'nachname', text: 'Schüler noch nicht abgeglichen' })
    return fehler
  }
  resolveSchueler(row, verzeichnis)
  if (row._lookupStatus === 'not_found') fehler.push({ feld: 'schuelerId', text: mitId ? `Schüler-ID ${row.schuelerId.trim()} nicht gefunden` : 'Schüler nicht gefunden' })
  if (row._lookupStatus === 'mismatch')  fehler.push({ feld: 'schuelerId', text: `Schüler-ID ${row.schuelerId.trim()} passt nicht zu Name/Geburtsdatum` })
  if (row._lookupStatus === 'ambiguous') fehler.push({ feld: 'nachname', text: 'Schüler nicht eindeutig (mehrere Treffer)' })
  return fehler
}

// ── Katalog ──────────────────────────────────────────────────────────────────

export interface KatalogEintrag {
  id: number
  /** Bezeichnungen, unter denen der Eintrag in der Datei stehen darf */
  namen: (string | null | undefined)[]
}

export interface KatalogVerzeichnis {
  /** Name (lowercase) → IDs; mehrere IDs = Name nicht eindeutig */
  nachName: Map<string, number[]>
  nachId: Map<number, string[]>
}

export function buildKatalogVerzeichnis(katalog: KatalogEintrag[]): KatalogVerzeichnis {
  const nachName = new Map<string, number[]>()
  const nachId = new Map<number, string[]>()
  for (const eintrag of katalog) {
    const namen = [...new Set(eintrag.namen.map(norm).filter(Boolean))]
    nachId.set(eintrag.id, namen)
    for (const name of namen) nachName.set(name, [...(nachName.get(name) ?? []), eintrag.id])
  }
  return { nachName, nachId }
}

/**
 * Zuordnung über die ID, falls angegeben, sonst über den Namen. Ein zusätzlich angegebener Name
 * muss zur ID passen, damit ein Tippfehler in der ID nicht unbemerkt bleibt.
 * felder: Namen der beiden Spalten für die Fehlermarkierung.
 */
export function resolveKatalogEintrag(
  katalog: KatalogVerzeichnis,
  eintragId: string,
  eintragName: string,
  label: string,
  felder: { id: string; name: string },
): { id: number } | FeldFehler {
  const rawId = eintragId.trim()
  const name = eintragName.trim()
  if (rawId) {
    const id = Number(rawId)
    const namen = /^\d+$/.test(rawId) ? katalog.nachId.get(id) : undefined
    if (!namen) return { feld: felder.id, text: `${label} mit der ID „${rawId}" ist nicht im Katalog der Schule` }
    if (name && !namen.includes(norm(name))) return { feld: felder.id, text: `${label}: ID ${rawId} passt nicht zu „${name}"` }
    return { id }
  }
  const ids = katalog.nachName.get(norm(name)) ?? []
  if (ids.length === 1) return { id: ids[0] }
  return { feld: felder.name, text: `${label} „${name}" ${ids.length ? 'ist im Katalog nicht eindeutig – bitte die ID angeben' : 'ist nicht im Katalog der Schule'}` }
}
