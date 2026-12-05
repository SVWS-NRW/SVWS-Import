import { jaNeinFehler, parseJaNein } from '@/utils/jaNein'
import {
  createKurs,
  createSchuelerLeistungsdaten,
  deleteSchuelerLeistungsdaten,
  fetchFaecher,
  fetchJahrgaenge,
  fetchKurseFuerAbschnitt,
  fetchLehrkraefte,
  fetchLeistungsdatenFuerLernabschnitt,
  fetchLernabschnittId,
  fetchSchuelerAuswahlliste,
  patchSchuelerLeistungsdaten,
  type DbKursEintrag,
  type LehrkraftListEntry,
  type SchuelerAuswahl,
} from './svwsService'
import { parseCsvZeile, type UnterrichtDuplikatModus } from './klassenunterrichtService'
import type { FachDetails } from '@/models/Faecher'
import type { JahrgangDetails } from '@/models/Jahrgaenge'
import type { Schuljahresabschnitt } from '@/models/Schule'

/**
 * Kursunterricht und Schülerunterricht: Erst werden Kurse angelegt, dann erhalten Schüler über ihre
 * Leistungsdaten ein Fach mit Kurs. Genutzt von den Reitern „Kursunterricht“ und „Schülerunterricht“
 * und vom Statistik-Import.
 */

interface BaseRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
}

export interface KursRow extends BaseRow {
  schuljahr: string
  abschnitt: string
  kuerzel: string
  lehrerkuerzel: string
  kursart: string
  fach: string
  jahrgaenge: string
  zeugnisbezeichnung: string
  wochenstunden: string
  wochenstundenlehrkraft: string
  fortschreibungsart: string
  schienen: string
  istepochal: string
  // aufgelöste IDs
  idSchuljahresabschnitt: number | null
  idFach: number | null
  idLehrer: number | null
  idJahrgaenge: number[]
  /** In der Datenbank oder in der Datei doppelt */
  _duplicate: boolean
  /** Den Kurs gibt es in der Datenbank schon (gleiches Kürzel, Fach, Kursart und gleiche Jahrgänge) */
  _vorhanden?: boolean
}

export interface SchuelerUnterrichtRow extends BaseRow {
  nachname: string
  vorname: string
  geburtsdatum: string
  schuljahr: string
  abschnitt: string
  fach: string
  fachlehrer: string
  kurs: string
  kursart: string
  jahrgaenge: string
  note: string
  abiturfach: string
  wochenstd: string
  externeschulnr: string
  zusatzkraft: string
  wochenstdzusatzkraft: string
  fehlstd: string
  unentschfehlstd: string
  mahnung: string
  mahndatum: string
  // aufgelöste IDs
  idSchuljahresabschnitt: number | null
  idSchueler: number | null
  idFach: number | null
  idKurs: number | null
  idLehrer: number | null
  idZusatzkraft: number | null
  idLernabschnitt: number | null
  /** Ergebnis des Imports für die Status-Anzeige */
  _result?: 'angelegt' | 'ueberschrieben' | 'uebersprungen'
}

export interface KursKataloge {
  lehrkraefte: LehrkraftListEntry[]
  faecher: FachDetails[]
  jahrgaenge: JahrgangDetails[]
  abschnitte: Schuljahresabschnitt[]
  /** Kurse der Datenbank je Schuljahresabschnitt */
  kurseJeAbschnitt: Record<number, DbKursEintrag[]>
  /** Abschnitt für Zeilen ohne Schuljahr und Abschnitt */
  standardAbschnittId: number | null
}

export interface SchuelerUnterrichtKataloge extends Omit<KursKataloge, 'jahrgaenge'> {
  /** Aktive Schüler der Abschnitte der Datei */
  schueler: SchuelerAuswahl[]
}

export interface SchuelerUnterrichtErgebnis {
  total: number
  done: number
  errors: number
  created: number
  updated: number
  skipped: number
}

// ── Einlesen ──────────────────────────────────────────────────────────────

function leseCsv(text: string): { zeilen: string[][]; spalte: (zeile: string[], namen: string[]) => string } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim())
  if (lines.length < 2) throw new Error('Keine Datenzeilen gefunden')
  const sep = lines[0].includes(';') ? ';' : lines[0].includes('|') ? '|' : ','
  const header = parseCsvZeile(lines[0], sep).map(h => h.toLowerCase())
  const col = (names: string[]) => names.reduce((found, n) => found !== -1 ? found : header.indexOf(n), -1)
  return {
    zeilen: lines.slice(1).map(l => parseCsvZeile(l, sep)),
    spalte: (zeile, namen) => (zeile[col(namen)] ?? '').trim(),
  }
}

export async function parseKurseCsv(file: File): Promise<KursRow[]> {
  const { zeilen, spalte } = leseCsv(await file.text())
  const rows: KursRow[] = zeilen.map(c => {
    const get = (names: string[]) => spalte(c, names)
    return {
      _id: crypto.randomUUID(),
      _valid: true,
      _errors: [],
      _sent: false,
      schuljahr:             get(['schuljahr', 'jahr']),
      abschnitt:             get(['abschnitt']),
      kuerzel:               get(['kuerzel']),
      lehrerkuerzel:         get(['lehrerkuerzel', 'lehrer', 'fachlehrer']),
      kursart:               get(['kursart']),
      fach:                  get(['fach']),
      jahrgaenge:            get(['jahrgaenge', 'jahrgang']),
      zeugnisbezeichnung:    get(['zeugnisbezeichnung', 'bezeichnungzeugnis']),
      wochenstunden:         get(['wochenstunden', 'wochenstd.']),
      wochenstundenlehrkraft: get(['wochenstundenlehrkraft', 'wochenstundenlehrer']),
      fortschreibungsart:    get(['fortschreibungsart']),
      schienen:              get(['schienen']),
      istepochal:            get(['istepochal', 'istepochalunterricht']),
      idSchuljahresabschnitt: null,
      idFach: null,
      idLehrer: null,
      idJahrgaenge: [],
      _duplicate: false,
    }
  })
  if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
  return rows
}

export async function parseSchuelerUnterrichtCsv(file: File): Promise<SchuelerUnterrichtRow[]> {
  const { zeilen, spalte } = leseCsv(await file.text())
  const rows: SchuelerUnterrichtRow[] = zeilen.map(c => {
    const get = (names: string[]) => spalte(c, names)
    return {
      _id: crypto.randomUUID(),
      _valid: true,
      _errors: [],
      _sent: false,
      nachname:             get(['nachname']),
      vorname:              get(['vorname']),
      geburtsdatum:         get(['geburtsdatum']),
      schuljahr:            get(['schuljahr', 'jahr']),
      abschnitt:            get(['abschnitt']),
      fach:                 get(['fach']),
      fachlehrer:           get(['fachlehrer']),
      kurs:                 get(['kurs']),
      kursart:              get(['kursart']),
      jahrgaenge:           get(['jahrgaenge', 'jahrgang']),
      note:                 get(['note']),
      abiturfach:           get(['abiturfach']),
      wochenstd:            get(['wochenstd', 'wochenstunden']),
      externeschulnr:       get(['externeschulnr']),
      zusatzkraft:          get(['zusatzkraft']),
      wochenstdzusatzkraft: get(['wochenstdzusatzkraft']),
      fehlstd:              get(['fehlstd']),
      unentschfehlstd:      get(['unentschfehlstd']),
      mahnung:              get(['mahnung']),
      mahndatum:            get(['mahndatum']),
      idSchuljahresabschnitt: null,
      idSchueler: null,
      idFach: null,
      idKurs: null,
      idLehrer: null,
      idZusatzkraft: null,
      idLernabschnitt: null,
    }
  })
  if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
  return rows
}

// ── Kataloge laden ────────────────────────────────────────────────────────

/** Abschnitte, die in der Datei vorkommen, plus der Standard-Abschnitt */
function abschnittIdsDerDatei(
  rows: Array<{ schuljahr: string; abschnitt: string }>,
  abschnitte: Schuljahresabschnitt[],
  standardAbschnittId: number | null,
): number[] {
  const ids = new Set<number>()
  if (standardAbschnittId !== null) ids.add(standardAbschnittId)
  for (const row of rows) {
    const sja = findeAbschnitt(row, abschnitte)
    if (sja) ids.add(sja.id)
  }
  return [...ids]
}

function findeAbschnitt(row: { schuljahr: string; abschnitt: string }, abschnitte: Schuljahresabschnitt[]) {
  return abschnitte.find(a => String(a.schuljahr) === row.schuljahr && String(a.abschnitt) === row.abschnitt)
}

/** Lädt nur, was noch nicht in `vorhanden` steht (die Reiter halten die Kataloge zwischen den Dateien) */
export async function ladeKursKataloge(
  rows: KursRow[],
  abschnitte: Schuljahresabschnitt[],
  standardAbschnittId: number | null,
  vorhanden: Partial<KursKataloge> = {},
): Promise<KursKataloge> {
  const [lehrkraefte, faecher, jahrgaenge] = await Promise.all([
    vorhanden.lehrkraefte?.length ? vorhanden.lehrkraefte : fetchLehrkraefte(),
    vorhanden.faecher?.length ? vorhanden.faecher : fetchFaecher(),
    vorhanden.jahrgaenge?.length ? vorhanden.jahrgaenge : fetchJahrgaenge(),
  ])
  const kurseJeAbschnitt = { ...vorhanden.kurseJeAbschnitt }
  await Promise.all(abschnittIdsDerDatei(rows, abschnitte, standardAbschnittId)
    .filter(id => !kurseJeAbschnitt[id])
    .map(async id => { kurseJeAbschnitt[id] = await fetchKurseFuerAbschnitt(id) }))
  return { lehrkraefte, faecher, jahrgaenge, abschnitte, kurseJeAbschnitt, standardAbschnittId }
}

/** Kurse und aktive Schüler werden immer neu geladen: Kurse können gerade erst angelegt worden sein */
export async function ladeSchuelerUnterrichtKataloge(
  rows: SchuelerUnterrichtRow[],
  abschnitte: Schuljahresabschnitt[],
  standardAbschnittId: number | null,
  vorhanden: Partial<Pick<KursKataloge, 'lehrkraefte' | 'faecher'>> = {},
): Promise<SchuelerUnterrichtKataloge> {
  const [lehrkraefte, faecher] = await Promise.all([
    vorhanden.lehrkraefte?.length ? vorhanden.lehrkraefte : fetchLehrkraefte(),
    vorhanden.faecher?.length ? vorhanden.faecher : fetchFaecher(),
  ])
  const kurseJeAbschnitt: Record<number, DbKursEintrag[]> = {}
  const schueler: SchuelerAuswahl[] = []
  await Promise.all(abschnittIdsDerDatei(rows, abschnitte, standardAbschnittId).map(async id => {
    const [kurse, alleSchueler] = await Promise.all([fetchKurseFuerAbschnitt(id), fetchSchuelerAuswahlliste(id)])
    kurseJeAbschnitt[id] = kurse
    for (const s of alleSchueler.filter(s => s.status === 2)) {
      if (!schueler.some(x => x.id === s.id)) schueler.push(s)
    }
  }))
  return { lehrkraefte, faecher, abschnitte, kurseJeAbschnitt, standardAbschnittId, schueler }
}

// ── Prüfen ────────────────────────────────────────────────────────────────

/** Unterricht im Klassenverband gehört in den Klassenunterricht, nicht in einen Kurs */
const KURSART_KLASSENVERBAND = 'PUK'

function normDatum(d: string): string {
  const m = d.match(/^(\d{2})\.(\d{2})\.(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : d
}

/** Ordnet Abschnitt, Fach, Lehrkraft und Jahrgänge zu und prüft die Kurse (in place) */
export function pruefeKurse(rows: KursRow[], kataloge: KursKataloge): void {
  for (const row of rows) {
    row._errors = []

    if (row.schuljahr && row.abschnitt) {
      const sja = findeAbschnitt(row, kataloge.abschnitte)
      row.idSchuljahresabschnitt = sja?.id ?? null
      if (!sja) row._errors.push(`Schuljahresabschnitt ${row.schuljahr}/${row.abschnitt} nicht gefunden`)
    } else {
      row.idSchuljahresabschnitt = kataloge.standardAbschnittId
    }

    const fach = kataloge.faecher.find(f => f.kuerzel.toLowerCase() === row.fach.toLowerCase())
    row.idFach = fach?.id ?? null
    if (!fach && row.fach) row._errors.push(`Fach „${row.fach}" nicht gefunden`)

    const lehrer = kataloge.lehrkraefte.find(l => l.kuerzel.toLowerCase() === row.lehrerkuerzel.toLowerCase())
    row.idLehrer = lehrer?.id ?? null
    if (!lehrer && row.lehrerkuerzel) row._errors.push(`Lehrer „${row.lehrerkuerzel}" nicht gefunden`)

    row.idJahrgaenge = []
    for (const kuerzel of row.jahrgaenge.split(/[,/]/).map(s => s.trim()).filter(Boolean)) {
      const jg = kataloge.jahrgaenge.find(
        j => j.kuerzel?.toLowerCase() === kuerzel.toLowerCase() || j.kuerzelStatistik?.toLowerCase() === kuerzel.toLowerCase(),
      )
      if (jg) row.idJahrgaenge.push(jg.id)
      else row._errors.push(`Jahrgang „${kuerzel}" nicht gefunden`)
    }

    // Duplikat-Check gegen DB — nur wenn kuerzel + idFach + kursart + idJahrgaenge übereinstimmen
    row._duplicate = false
    row._vorhanden = false
    if (row.idSchuljahresabschnitt !== null && row.kuerzel && row.idFach !== null) {
      const dbKurse = kataloge.kurseJeAbschnitt[row.idSchuljahresabschnitt] ?? []
      const rowJg = [...row.idJahrgaenge].sort((a, b) => a - b)
      const isDuplicate = dbKurse.some(k => {
        if (k.kuerzel.toLowerCase() !== row.kuerzel.toLowerCase()) return false
        if (k.idFach !== row.idFach) return false
        if ((k.kursartAllg ?? '').toLowerCase() !== row.kursart.toLowerCase()) return false
        const dbJg = [...(k.idJahrgaenge ?? [])].sort((a, b) => a - b)
        return dbJg.length === rowJg.length && dbJg.every((id, i) => id === rowJg[i])
      })
      if (isDuplicate) {
        row._duplicate = true
        row._vorhanden = true
        row._errors.push(`Kurs mit Kürzel „${row.kuerzel}", diesem Fach, dieser Kursart und diesen Jahrgängen existiert bereits`)
      }
    }

    if (row.kursart.trim().toUpperCase() === KURSART_KLASSENVERBAND) {
      row._errors.push(`Kursart „${row.kursart.trim()}“ (Unterricht im Klassenverband) ist für Kurse nicht zulässig, z. B. PUT verwenden`)
    }

    row._errors.push(...jaNeinFehler([[row.istepochal, 'Epochal']]))
    row._valid = row._errors.length === 0
  }
  pruefeKursDuplikateInDatei(rows)
}

function pruefeKursDuplikateInDatei(rows: KursRow[]): void {
  const seen = new Map<string, KursRow[]>()
  for (const row of rows) {
    if (!row.kuerzel || row.idSchuljahresabschnitt === null) continue
    const key = `${row.idSchuljahresabschnitt}::${row.kuerzel.toLowerCase()}`
    seen.set(key, [...(seen.get(key) ?? []), row])
  }
  for (const group of seen.values()) {
    if (group.length < 2) continue
    for (const row of group) {
      if (row._duplicate) continue
      row._duplicate = true
      row._valid = false
      row._errors.push(`Kürzel „${row.kuerzel}" kommt in der Datei mehrfach im selben Abschnitt vor`)
    }
  }
}

/** Ordnet Abschnitt, Schüler, Fach, Lehrkräfte und Kurs zu und prüft die Zeilen (in place) */
export function pruefeSchuelerUnterricht(rows: SchuelerUnterrichtRow[], kataloge: SchuelerUnterrichtKataloge): void {
  for (const row of rows) {
    row._errors = []

    if (row.schuljahr && row.abschnitt) {
      const sja = findeAbschnitt(row, kataloge.abschnitte)
      row.idSchuljahresabschnitt = sja?.id ?? null
      if (!sja) row._errors.push(`Abschnitt ${row.schuljahr}/${row.abschnitt} nicht gefunden`)
    } else {
      row.idSchuljahresabschnitt = kataloge.standardAbschnittId
    }

    const match = kataloge.schueler.find(s => {
      if (s.nachname.toLowerCase() !== row.nachname.toLowerCase()) return false
      if (s.vorname.toLowerCase() !== row.vorname.toLowerCase()) return false
      if (!row.geburtsdatum) return true
      return normDatum(String(s.geburtsdatum ?? '')) === normDatum(row.geburtsdatum)
    })
    row.idSchueler = match?.id ?? null
    if (!match) row._errors.push(`Schüler „${row.nachname}, ${row.vorname}" nicht gefunden`)

    const fach = kataloge.faecher.find(f => f.kuerzel.toLowerCase() === row.fach.toLowerCase())
    row.idFach = fach?.id ?? null
    if (!fach && row.fach) row._errors.push(`Fach „${row.fach}" nicht gefunden`)

    const lehrer = kataloge.lehrkraefte.find(l => l.kuerzel.toLowerCase() === row.fachlehrer.toLowerCase())
    row.idLehrer = lehrer?.id ?? null
    if (!lehrer && row.fachlehrer) row._errors.push(`Lehrer „${row.fachlehrer}" nicht gefunden`)

    const zusatz = kataloge.lehrkraefte.find(l => l.kuerzel.toLowerCase() === row.zusatzkraft.toLowerCase())
    row.idZusatzkraft = zusatz?.id ?? null
    if (!zusatz && row.zusatzkraft) row._errors.push(`Zusatzkraft „${row.zusatzkraft}" nicht gefunden`)

    row.idKurs = null
    if (row.kurs && row.idSchuljahresabschnitt !== null) {
      const dbKurse = kataloge.kurseJeAbschnitt[row.idSchuljahresabschnitt] ?? []
      const matched = dbKurse.find(k => k.kuerzel.toLowerCase() === row.kurs.toLowerCase())
      row.idKurs = matched?.id ?? null
      if (!matched) row._errors.push(`Kurs „${row.kurs}" in diesem Abschnitt nicht gefunden`)
    }

    row._errors.push(...jaNeinFehler([[row.mahnung, 'Mahnung']]))
    row._valid = row._errors.length === 0
  }
}

// ── Senden ────────────────────────────────────────────────────────────────

function mapFortschreibungsart(raw: string): number {
  switch (raw.trim().toLowerCase()) {
    case 'jghoch':    return 1  // Nur Definition, Jahrgang hochschreiben
    case 'jghalten':  return 2  // Nur Definition, Jahrgang beibehalten
    case 'komplett':  return 3  // Komplett
    default:          return 0  // keine
  }
}

/** Legt die gültigen, noch nicht gesendeten Kurse an; Fehler stehen danach in `_errors` */
export async function importiereKurse(
  rows: KursRow[],
  fortschritt?: (stand: { done: number; errors: number }) => void,
): Promise<{ sent: number; failed: number }> {
  let sent = 0
  let failed = 0
  for (const row of rows) {
    if (!row._valid || row._sent) continue
    if (row.idFach === null || row.idSchuljahresabschnitt === null) {
      failed++
      fortschritt?.({ done: sent + failed, errors: failed })
      continue
    }
    const result = await createKurs({
      idSchuljahresabschnitt: row.idSchuljahresabschnitt,
      kuerzel:                row.kuerzel || `${row.fach}${row.kursart}`,
      idJahrgaenge:           row.idJahrgaenge,
      idFach:                 row.idFach,
      idLehrer:               row.idLehrer,
      kursartAllg:            row.kursart,
      sortierung:             0,
      istSichtbar:            true,
      schienen:               [],
      wochenstunden:          parseInt(row.wochenstunden) || 0,
      wochenstundenLehrer:    parseInt(row.wochenstundenlehrkraft) || parseInt(row.wochenstunden) || 0,
      idKursFortschreibungsart: mapFortschreibungsart(row.fortschreibungsart),
      schulnummer:            null,
      istEpochalunterricht:   parseJaNein(row.istepochal) ?? false,
      bezeichnungZeugnis:     row.zeugnisbezeichnung,
    })
    if (result.success) {
      row._sent = true
      sent++
    } else {
      row._errors = [result.error ?? 'Fehler beim Anlegen des Kurses']
      failed++
    }
    fortschritt?.({ done: sent + failed, errors: failed })
  }
  return { sent, failed }
}

/**
 * Legt je Zeile die Leistungsdaten des Schülers im Fach an (mit Kurs, Lehrkraft usw.) oder behandelt
 * vorhandene Leistungsdaten im Fach nach `modus`. Ergebnis und Fehler stehen danach in der Zeile.
 */
export async function importiereSchuelerUnterricht(
  rows: SchuelerUnterrichtRow[],
  modus: UnterrichtDuplikatModus,
  fortschritt?: (stand: SchuelerUnterrichtErgebnis) => void,
): Promise<SchuelerUnterrichtErgebnis> {
  const zuSenden = rows.filter(r => r._valid && !r._sent)
  const stand: SchuelerUnterrichtErgebnis = { total: zuSenden.length, done: 0, errors: 0, created: 0, updated: 0, skipped: 0 }
  fortschritt?.({ ...stand })

  const lernabschnittCache = new Map<string, number | null>()
  async function getLernabschnittId(schuelerId: number, abschnittId: number): Promise<number | null> {
    const key = `${schuelerId}:${abschnittId}`
    if (lernabschnittCache.has(key)) return lernabschnittCache.get(key)!
    const id = await fetchLernabschnittId(schuelerId, abschnittId)
    lernabschnittCache.set(key, id)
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

  function fehler(row: SchuelerUnterrichtRow, meldung: string): void {
    row._errors.push(meldung)
    row._valid = false
    stand.errors++
  }

  for (const row of zuSenden) {
    await sendeZeile(row)
    stand.done++
    fortschritt?.({ ...stand })
  }
  return stand

  async function sendeZeile(row: SchuelerUnterrichtRow): Promise<void> {
    if (row.idSchueler === null || row.idFach === null || row.idSchuljahresabschnitt === null) {
      row._valid = false
      stand.errors++
      return
    }

    const lernabschnittId = await getLernabschnittId(row.idSchueler, row.idSchuljahresabschnitt)
    if (lernabschnittId === null) return fehler(row, 'Lernabschnitt nicht gefunden')

    const patch: Record<string, unknown> = {}
    if (row.idLehrer !== null)         patch.lehrerID                 = row.idLehrer
    if (row.idKurs !== null)           patch.kursID                   = row.idKurs
    if (row.kursart)                   patch.kursart                  = row.kursart
    if (row.note)                      patch.note                     = row.note
    if (row.abiturfach)                patch.abifach                  = parseInt(row.abiturfach) || null
    if (row.wochenstd)                 patch.wochenstunden            = parseInt(row.wochenstd) || null
    if (row.externeschulnr)            patch.koopSchule               = row.externeschulnr
    if (row.idZusatzkraft !== null)    patch.zusatzkraftID            = row.idZusatzkraft
    if (row.wochenstdzusatzkraft)      patch.zusatzkraftWochenstunden = parseInt(row.wochenstdzusatzkraft) || null
    if (row.fehlstd)                   patch.fehlstundenGesamt        = parseInt(row.fehlstd) || 0
    if (row.unentschfehlstd)           patch.fehlstundenUnentschuldigt = parseInt(row.unentschfehlstd) || 0
    const mahnung = parseJaNein(row.mahnung)
    if (mahnung !== null)              patch.istGemahnt               = mahnung
    if (row.mahndatum)                 patch.mahndatum                = row.mahndatum

    // Vorhandener Eintrag für dieses Fach? Behandlung je nach gewähltem Modus
    const vorhandene = modus === 'zusaetzlich' ? [] : await getVorhandene(lernabschnittId)
    const vorhanden = vorhandene.find(e => e.fachID === row.idFach)
    if (vorhanden && modus === 'ueberspringen') {
      row._errors.push(`Leistungsdaten für Fach „${row.fach}" bereits vorhanden — übersprungen`)
      row._result = 'uebersprungen'
      row._sent = true  // als "bereits erledigt" markieren, Button importiert nicht erneut
      stand.skipped++
      return
    }

    if (vorhanden && modus === 'ueberschreiben') {
      if (Object.keys(patch).length > 0) {
        const patchResult = await patchSchuelerLeistungsdaten(vorhanden.id, patch)
        if (!patchResult.success) return fehler(row, patchResult.error ?? 'Fehler beim Überschreiben')
      }
      row._result = 'ueberschrieben'
      row._sent = true
      stand.updated++
      return
    }

    const createResult = await createSchuelerLeistungsdaten(lernabschnittId, row.idFach)
    if (!createResult.success || !createResult.id) return fehler(row, createResult.error ?? 'Fehler beim Anlegen')

    if (Object.keys(patch).length > 0) {
      const patchResult = await patchSchuelerLeistungsdaten(createResult.id, patch)
      if (!patchResult.success) {
        // Rollback: soeben angelegten Eintrag wieder löschen
        await deleteSchuelerLeistungsdaten(createResult.id)
        return fehler(row, (patchResult.error ?? 'Fehler beim Patchen') + ' — Eintrag wurde rückgängig gemacht')
      }
    }

    // Lokalen Cache aktualisieren, damit ein zweiter Eintrag im gleichen Lauf erkannt wird
    vorhandene.push({ id: createResult.id, fachID: row.idFach })
    row._result = 'angelegt'
    row._sent = true
    stand.created++
  }
}
