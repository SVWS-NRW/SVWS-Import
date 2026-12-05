/**
 * Prüfung der Abiturdaten für die Statistik. Die Regeln folgen dem, was der Statistik-Reiter „Abitur“
 * im SVWS-Server auswertet (SchuelerStatistikService.getSchuelerAbiturDaten): mindestens vier
 * Prüfungsfächer, lückenlos nummeriert, jedes mit Statistikkürzel.
 */
import type { FachDetails } from '@/models/Faecher'
import { ABITUR_FACH_FELDER, type AbiturAbschnitt, type AbiturImportRow, type AbiturKataloge } from '@/models/SchuelerAbitur'
import type { ImportDaten } from '@/models/SchuelerImportZeile'
import { parseJaNein } from '@/utils/jaNein'
import type { FeldFehler } from '@/utils/schuelerAbgleich'

export function buildAbiturKataloge(faecher: FachDetails[]): AbiturKataloge {
  const faecherNachKuerzel = new Map<string, FachDetails[]>()
  const faecherNachStatistik = new Map<string, FachDetails[]>()
  const add = (map: Map<string, FachDetails[]>, key: string | null | undefined, fach: FachDetails) => {
    const k = (key ?? '').trim().toLowerCase()
    if (k) map.set(k, [...(map.get(k) ?? []), fach])
  }
  for (const fach of faecher) {
    add(faecherNachKuerzel, fach.kuerzel, fach)
    add(faecherNachStatistik, fach.kuerzelStatistik, fach)
  }
  return { faecherNachKuerzel, faecherNachStatistik }
}

/** Fach der Schule zu einem Kürzel: zuerst das Fachkürzel, dann das Statistikkürzel */
function loeseFach(kuerzel: string, kataloge: AbiturKataloge): FachDetails | string {
  const key = kuerzel.toLowerCase()
  const nachKuerzel = kataloge.faecherNachKuerzel.get(key) ?? []
  if (nachKuerzel.length > 1) return `„${kuerzel}“ ist im Fächerkatalog mehrfach vorhanden`
  const nachStatistik = kataloge.faecherNachStatistik.get(key) ?? []
  const fach = nachKuerzel[0] ?? (nachStatistik.length === 1 ? nachStatistik[0] : undefined)
  if (!fach) {
    return nachStatistik.length > 1
      ? `Statistikkürzel „${kuerzel}“ passt zu mehreren Fächern (${nachStatistik.map(f => f.kuerzel).join(', ')}) – bitte das Fachkürzel angeben`
      : `„${kuerzel}“ ist kein Fach der Schule`
  }
  if (!fach.kuerzelStatistik?.trim()) return `Fach „${fach.kuerzel}“ hat kein Statistikkürzel`
  return fach
}

const NOTE = /^([1-3]\.\d|4\.0)$/

/**
 * abschnitt: Abschnitt des letzten Lernabschnitts. Die Statistik wird im Herbst geliefert, die
 * Abiturienten sind dann Abgänger; sie wertet Abiturdaten aus dem Abschnitt der letzten Versetzung aus
 * (2. Halbjahr des Vorjahres, am WB der vorige Abschnitt). Das ist der letzte Lernabschnitt der Abiturienten.
 */
export function pruefeAbitur(row: AbiturImportRow, kataloge: AbiturKataloge, abschnitt: AbiturAbschnitt): { daten: ImportDaten; fehler: FeldFehler[] } {
  const daten: ImportDaten = {}
  const fehler: FeldFehler[] = []
  const statistik: string[] = []

  // ── Prüfungsfächer ──
  const belegt = new Map<number, string>()
  if (ABITUR_FACH_FELDER.every(feld => !row[feld].trim())) {
    fehler.push({ feld: 'ab1', text: 'Abiturfächer fehlen' })
  }
  ABITUR_FACH_FELDER.forEach((feld, i) => {
    const nr = i + 1
    const wert = row[feld].trim()
    if (!wert) {
      if (nr <= 4 && fehler.every(f => f.text !== 'Abiturfächer fehlen')) fehler.push({ feld, text: `${nr}. Abiturfach fehlt` })
      return
    }
    if (wert.includes(',')) {
      fehler.push({ feld, text: `${nr}. Abiturfach: mehrere Fächer angegeben (${wert})` })
      return
    }
    const fach = loeseFach(wert, kataloge)
    if (typeof fach === 'string') {
      fehler.push({ feld, text: `${nr}. Abiturfach: ${fach}` })
      return
    }
    const vorher = belegt.get(fach.id)
    if (vorher) {
      fehler.push({ feld, text: `${nr}. Abiturfach: „${fach.kuerzel}“ ist bereits ${vorher}. Abiturfach` })
      return
    }
    belegt.set(fach.id, String(nr))
    statistik[i] = fach.kuerzelStatistik!.trim()
    daten[`idFach${nr}`] = fach.id
  })
  // Ein fünftes Fach ohne viertes gäbe eine Lücke; das vierte fehlt dann ohnehin als Fehler
  row._statistik = Array.from({ length: statistik.length }, (_, i) => statistik[i] ?? '—').join(' · ')

  // ── Note ──
  const note = row.note.trim()
  if (note) {
    if (NOTE.test(note)) daten.note = note
    else fehler.push({ feld: 'note', text: `Abiturnote „${note}“ ist ungültig (1.0 bis 4.0, eine Nachkommastelle)` })
  }

  // ── Status ──
  const status = (feld: 'zugelassen' | 'bestanden' | 'zurueckgetreten', label: string): boolean => {
    const wert = row[feld].trim()
    const ja = parseJaNein(wert)
    if (wert && ja === null) fehler.push({ feld, text: `${label}: „${wert}“ ist kein J/N-Wert` })
    return ja === true
  }
  const istZugelassen = status('zugelassen', 'Zugelassen')
  const hatBestanden = status('bestanden', 'Bestanden')
  const istZurueckgetreten = status('zurueckgetreten', 'Zurückgetreten')
  if (hatBestanden && !istZugelassen) fehler.push({ feld: 'bestanden', text: 'Bestanden setzt die Zulassung voraus' })
  if (hatBestanden && istZurueckgetreten) fehler.push({ feld: 'zurueckgetreten', text: 'Zurückgetreten und bestanden schließen sich aus' })
  Object.assign(daten, { istZugelassen, hatBestanden, istZurueckgetreten })

  // ── Abschnitt ── (nur prüfbar, wenn der Schüler zugeordnet ist)
  row._abschnitt = abschnitt?.label ?? ''
  if (row._schuelerId !== null) {
    if (abschnitt === undefined) fehler.push({ feld: '_abschnitt', text: 'Lernabschnitte des Schülers konnten nicht geladen werden' })
    else if (abschnitt === null) fehler.push({ feld: '_abschnitt', text: 'Der Schüler hat keinen Lernabschnitt' })
    else daten.idSchuljahresabschnitt = abschnitt.id
  }

  return { daten, fehler }
}
