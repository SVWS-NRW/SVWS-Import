import { jaNeinFehler, parseJaNein } from '@/utils/jaNein'
import {
  createLeistungsdaten,
  fetchFaecher,
  fetchKlassenDetails,
  fetchLehrkraefte,
  fetchLeistungsdatenFuerLernabschnitt,
  fetchLernabschnittId,
  fetchSchuelerAuswahlliste,
  patchSchuelerLeistungsdaten,
  type LehrkraftListEntry,
} from './svwsService'
import { fetchKursartenForSchulform } from './katalogService'
import type { KlasseDetails } from '@/models/Klassen'
import type { FachDetails } from '@/models/Faecher'
import type { Schuljahresabschnitt } from '@/models/Schule'

/**
 * Klassenunterricht: Je Zeile erhalten alle aktiven Schüler einer Klasse Leistungsdaten im Fach.
 * Genutzt vom Reiter „Klassenunterricht“ und vom Statistik-Import.
 */

export type UnterrichtDuplikatModus = 'ueberspringen' | 'ueberschreiben' | 'zusaetzlich'

export interface KlassenunterrichtRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  schuljahr: string
  abschnitt: string
  klasse: string
  lehrerKuerzel: string
  kursart: string
  fach: string
  wochenstunden: string
  aufsZeugnis: string
  // aufgelöste IDs
  idSchuljahresabschnitt: number | null
  idKlasse: number | null
  idLehrer: number | null
  idFach: number | null
  _kursartOk: boolean
  /** Ergebnis je Schüler der Klasse für die Status-Anzeige */
  _summary?: { created: number; updated: number; skipped: number; errors: number }
}

export interface KlassenunterrichtKataloge {
  lehrkraefte: LehrkraftListEntry[]
  faecher: FachDetails[]
  /** Zulässige Kursarten der Schulform; leer = keine Prüfung */
  kursarten: Set<string>
  /** Klassen des Abschnitts, in den importiert wird */
  klassen: KlasseDetails[]
}

export interface KlassenunterrichtErgebnis {
  total: number
  done: number
  errors: number
  created: number
  updated: number
  skipped: number
}

/** Zerlegt eine CSV-Zeile; Trennzeichen in Anführungszeichen bleiben erhalten */
export function parseCsvZeile(line: string, sep: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (const ch of line) {
    if (ch === '"') { inQuotes = !inQuotes }
    else if (ch === sep && !inQuotes) { result.push(current.trim()); current = '' }
    else { current += ch }
  }
  result.push(current.trim())
  return result
}

export async function parseKlassenunterrichtCsv(file: File): Promise<KlassenunterrichtRow[]> {
  const text = await file.text()
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim())
  if (lines.length < 2) throw new Error('Keine Datenzeilen gefunden')
  const sep = lines[0].includes(';') ? ';' : lines[0].includes('|') ? '|' : ','
  const header = parseCsvZeile(lines[0], sep).map(h => h.toLowerCase())
  const col = (names: string[]) => names.reduce((found, n) => found !== -1 ? found : header.indexOf(n), -1)

  const rows: KlassenunterrichtRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const c = parseCsvZeile(lines[i], sep)
    const get = (names: string[]) => (c[col(names)] ?? '').trim()
    rows.push({
      _id: crypto.randomUUID(),
      _valid: true,
      _errors: [],
      _sent: false,
      schuljahr:     get(['schuljahr', 'jahr']),
      abschnitt:     get(['abschnitt']),
      klasse:        get(['klasse']),
      lehrerKuerzel: get(['lehrerkuerzel', 'lehrer', 'fachlehrer']),
      kursart:       get(['kursart']),
      fach:          get(['fach']),
      wochenstunden: get(['wochenstunden', 'wochenstd.']),
      aufsZeugnis:   get(['aufszerugnis', 'aufszeugnis']),
      idSchuljahresabschnitt: null,
      idKlasse: null,
      idLehrer: null,
      idFach: null,
      _kursartOk: false,
    })
  }
  if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
  return rows
}

export async function ladeKlassenunterrichtKataloge(idSchuljahresabschnitt: number, schulform: string): Promise<KlassenunterrichtKataloge> {
  const [lehrkraefte, faecher, kursarten, klassen] = await Promise.all([
    fetchLehrkraefte(),
    fetchFaecher(),
    schulform ? fetchKursartenForSchulform(schulform) : Promise.resolve(new Set<string>()),
    fetchKlassenDetails(idSchuljahresabschnitt),
  ])
  return { lehrkraefte, faecher, kursarten, klassen }
}

/** Ordnet Lehrkraft, Fach und Klasse zu und prüft die Zeilen (in place) */
export function pruefeKlassenunterricht(
  rows: KlassenunterrichtRow[],
  kataloge: KlassenunterrichtKataloge,
  abschnitt: Schuljahresabschnitt | null | undefined,
  schulform: string | null,
): void {
  const selectedId = abschnitt?.id ?? null
  for (const row of rows) {
    row._errors = []

    // Abschnitt: immer der gewählte — nur Plausibilitätswarnung wenn CSV-Wert abweicht
    row.idSchuljahresabschnitt = selectedId
    if (selectedId === null) {
      row._errors.push('Kein Schuljahresabschnitt ausgewählt')
    } else if (abschnitt && row.schuljahr && row.abschnitt) {
      const csvMismatch = String(abschnitt.schuljahr) !== row.schuljahr || String(abschnitt.abschnitt) !== row.abschnitt
      if (csvMismatch) row._errors.push(`CSV-Abschnitt ${row.schuljahr}/${row.abschnitt} weicht vom gewählten Abschnitt ab`)
    }

    const lehrer = kataloge.lehrkraefte.find(l => l.kuerzel.toLowerCase() === row.lehrerKuerzel.toLowerCase())
    row.idLehrer = lehrer?.id ?? null
    if (!lehrer && row.lehrerKuerzel) row._errors.push(`Lehrer „${row.lehrerKuerzel}" nicht gefunden`)

    const fach = kataloge.faecher.find(f => f.kuerzel.toLowerCase() === row.fach.toLowerCase())
    row.idFach = fach?.id ?? null
    if (!fach && row.fach) row._errors.push(`Fach „${row.fach}" nicht gefunden`)

    const klasse = kataloge.klassen.find(k => k.kuerzel.toLowerCase() === row.klasse.toLowerCase())
    row.idKlasse = klasse?.id ?? null
    if (!klasse && row.klasse) row._errors.push(`Klasse „${row.klasse}" nicht im gewählten Abschnitt gefunden`)

    const kursarten = kataloge.kursarten
    row._kursartOk = !row.kursart || kursarten.size === 0 || kursarten.has(row.kursart)
    if (!row._kursartOk) row._errors.push(`Kursart „${row.kursart}" für Schulform ${schulform ?? '?'} nicht zulässig`)

    row._errors.push(...jaNeinFehler([[row.aufsZeugnis, 'Aufs Zeugnis']]))

    row._valid = row._errors.length === 0
  }
}

/**
 * Legt die Leistungsdaten für alle aktiven Schüler der Klassen an (oder überschreibt sie).
 * Die Zeilen erhalten ihr Ergebnis in _summary und _errors und gelten danach als gesendet.
 */
export async function importiereKlassenunterricht(
  rows: KlassenunterrichtRow[],
  abschnittId: number,
  modus: UnterrichtDuplikatModus,
  fortschritt?: (stand: KlassenunterrichtErgebnis) => void,
): Promise<KlassenunterrichtErgebnis> {
  // Alle Schüler des Abschnitts einmalig laden; nur aktive (status 2), nicht gelöschte Schüler
  const aktiveSchueler = (await fetchSchuelerAuswahlliste(abschnittId)).filter(s => s.status === 2)

  // Lernabschnitt-IDs cachen: ein Schüler kommt bei mehreren Fächern wieder vor
  const lernabschnittCache = new Map<number, number | null>()
  async function getLernabschnittId(schuelerId: number): Promise<number | null> {
    if (lernabschnittCache.has(schuelerId)) return lernabschnittCache.get(schuelerId)!
    const id = await fetchLernabschnittId(schuelerId, abschnittId)
    lernabschnittCache.set(schuelerId, id)
    return id
  }

  // Vorhandene Leistungsdaten je Lernabschnitt cachen (für Duplikaterkennung)
  const vorhandeneLeistungsdaten = new Map<number, Array<{ id: number; fachID: number }>>()
  async function getVorhandene(lernabschnittId: number) {
    if (vorhandeneLeistungsdaten.has(lernabschnittId)) return vorhandeneLeistungsdaten.get(lernabschnittId)!
    const data = await fetchLeistungsdatenFuerLernabschnitt(lernabschnittId)
    vorhandeneLeistungsdaten.set(lernabschnittId, data)
    return data
  }

  const total = rows.reduce((sum, row) => sum + aktiveSchueler.filter(s => s.idKlasse === row.idKlasse).length, 0)
  const stand: KlassenunterrichtErgebnis = { total, done: 0, errors: 0, created: 0, updated: 0, skipped: 0 }
  fortschritt?.({ ...stand })

  for (const row of rows) {
    if (row.idFach === null || row.idKlasse === null) continue
    const schuelerInKlasse = aktiveSchueler.filter(s => s.idKlasse === row.idKlasse)
    const summary = { created: 0, updated: 0, skipped: 0, errors: 0 }
    const fehler = new Set<string>()
    const wochenstunden = row.wochenstunden ? parseInt(row.wochenstunden) || null : null
    // null = keine Angabe: beim Überschreiben bleibt der vorhandene Wert, neu angelegt gilt Ja
    const aufZeugnis = parseJaNein(row.aufsZeugnis)

    for (const schueler of schuelerInKlasse) {
      const lernabschnittId = await getLernabschnittId(schueler.id)
      if (lernabschnittId === null) {
        summary.errors++
        fehler.add('Lernabschnitt nicht gefunden')
        continue
      }

      const vorhandene = modus === 'zusaetzlich' ? [] : await getVorhandene(lernabschnittId)
      const vorhanden = vorhandene.find(e => e.fachID === row.idFach)
      if (vorhanden && modus === 'ueberspringen') {
        summary.skipped++
        continue
      }
      if (vorhanden && modus === 'ueberschreiben') {
        const patch: Record<string, unknown> = { kursart: row.kursart }
        if (aufZeugnis !== null) patch.aufZeugnis = aufZeugnis
        if (row.idLehrer !== null) patch.lehrerID = row.idLehrer
        if (wochenstunden !== null) patch.wochenstunden = wochenstunden
        const result = await patchSchuelerLeistungsdaten(vorhanden.id, patch)
        if (result.success) summary.updated++
        else { summary.errors++; fehler.add(result.error ?? 'Fehler beim Überschreiben') }
        continue
      }

      const result = await createLeistungsdaten({
        lernabschnittID: lernabschnittId,
        fachID: row.idFach,
        kursart: row.kursart,
        lehrerID: row.idLehrer,
        wochenstunden,
        aufZeugnis: aufZeugnis ?? true,
      })
      if (result.success) {
        summary.created++
        // Lokalen Cache aktualisieren, damit doppelte CSV-Zeilen im gleichen Lauf erkannt werden
        if (result.id) vorhandene.push({ id: result.id, fachID: row.idFach })
      } else {
        summary.errors++
        fehler.add(result.error ?? 'Fehler beim Anlegen')
      }
    }

    stand.created += summary.created
    stand.updated += summary.updated
    stand.skipped += summary.skipped
    stand.errors += summary.errors
    stand.done += schuelerInKlasse.length
    row._summary = summary
    row._errors = [...fehler]
    row._sent = true
    fortschritt?.({ ...stand })
  }
  return stand
}
