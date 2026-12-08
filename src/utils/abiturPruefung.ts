/**
 * Prüfung der Abiturdaten. Die Regeln folgen dem, was PUT /abitur/schueler/{id} und der Statistik-Reiter
 * „Abitur“ verlangen: mindestens vier Prüfungsfächer, lückenlos nummeriert, jedes mit Statistikkürzel.
 * Wertebereiche und die Gültigkeit der Statistikkürzel je Schuljahr und Schulform prüft der Server.
 */
import type { FachDetails } from '@/models/Faecher'
import { ABITUR_FACH_FELDER, type AbiturAbschnitt, type AbiturImport, type AbiturImportRow, type AbiturKataloge } from '@/models/SchuelerAbitur'
import { normalisiereAbiturNote } from '@/utils/abiturDaten'
import { parseJaNein } from '@/utils/jaNein'
import type { FeldFehler } from '@/utils/schuelerAbgleich'

export function buildAbiturKataloge(faecher: FachDetails[], schulform: string | null, lehrer = new Map<number, string>()): AbiturKataloge {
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
  return {
    faecherNachKuerzel, faecherNachStatistik,
    waldorf: schulform === 'FW' || schulform === 'WF',
    lehrerNachKuerzel: new Map([...lehrer].map(([id, kuerzel]) => [kuerzel.trim().toLowerCase(), id])),
  }
}

/** Fach der Schule zu einem Kürzel: zuerst das Fachkürzel, dann das Statistikkürzel */
function loeseFach(kuerzel: string, kataloge: AbiturKataloge, mitStatistik: boolean): FachDetails | string {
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
  if (mitStatistik && !fach.kuerzelStatistik?.trim()) return `Fach „${fach.kuerzel}“ hat kein Statistikkürzel`
  return fach
}

const NOTE = /^([1-3],\d|4,0)$/

/**
 * abschnitt: der vorhandene bzw. der letzte passende Abschnitt, siehe AbiturAbschnitt. Die Statistik wird im
 * Herbst geliefert, die Abiturienten sind dann Abgänger; sie wertet Abiturdaten aus dem Abschnitt der letzten
 * Versetzung aus.
 */
export function pruefeAbitur(row: AbiturImportRow, kataloge: AbiturKataloge, abschnitt: AbiturAbschnitt): { daten: AbiturImport; fehler: FeldFehler[] } {
  const daten: AbiturImport = { idSchuljahresabschnitt: null, werte: { ...row._details?.werte }, faecher: [], alleFaecher: !!row._details?.alleFaecher }
  const fehler: FeldFehler[] = (row._details?.fehler ?? []).map(text => ({ feld: '_umfang', text }))
  const statistik: string[] = []

  // ── Prüfungsfächer ──
  const belegt = new Map<number, string>()
  if (ABITUR_FACH_FELDER.every(feld => !row[feld].trim())) {
    fehler.push({ feld: 'ab1', text: 'Abiturfächer fehlen' })
  }
  const hoechstes = ABITUR_FACH_FELDER.reduce((max, feld, i) => (row[feld].trim() ? i + 1 : max), 0)
  ABITUR_FACH_FELDER.forEach((feld, i) => {
    const nr = i + 1
    const wert = row[feld].trim()
    if (!wert) {
      if ((nr <= 4 || nr < hoechstes) && fehler.every(f => f.text !== 'Abiturfächer fehlen')) fehler.push({ feld, text: `${nr}. Abiturfach fehlt` })
      return
    }
    if (nr > 5 && !kataloge.waldorf) {
      fehler.push({ feld, text: `${nr}. Abiturfach: nur an Waldorfschulen möglich` })
      return
    }
    if (wert.includes(',')) {
      fehler.push({ feld, text: `${nr}. Abiturfach: mehrere Fächer angegeben (${wert})` })
      return
    }
    const fach = loeseFach(wert, kataloge, true)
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
    daten.faecher.push({ idFach: fach.id, abiturFach: nr, werte: {} })
  })
  row._statistik = Array.from({ length: statistik.length }, (_, i) => statistik[i] ?? '—').join(' · ')

  // ── Angaben je Fach (SchuelerAbiFaecher.dat oder CSV mit einer Zeile je Fach) ──
  const gesehen = new Set<number>()
  for (const { fach: kuerzel, lehrer, werte: angaben } of row._details?.faecher ?? []) {
    const werte = { ...angaben }
    if (lehrer) {
      const id = kataloge.lehrerNachKuerzel.get(lehrer.toLowerCase())
      if (id === undefined) fehler.push({ feld: '_umfang', text: `${kuerzel}: Lehrkraft „${lehrer}“ ist nicht vorhanden` })
      else werte.idFachlehrer = id
    }
    const fach = loeseFach(kuerzel, kataloge, false)
    if (typeof fach === 'string') {
      fehler.push({ feld: '_umfang', text: fach })
    } else if (gesehen.has(fach.id)) {
      fehler.push({ feld: '_umfang', text: `Fach „${fach.kuerzel}“ kommt mehrfach vor` })
    } else {
      gesehen.add(fach.id)
      const pruefungsfach = daten.faecher.find(f => f.idFach === fach.id)
      if (pruefungsfach) pruefungsfach.werte = werte
      else daten.faecher.push({ idFach: fach.id, abiturFach: null, werte })
    }
  }
  row._umfang = gesehen.size ? `${gesehen.size} Fächer` : ''

  // ── Note ──
  const note = normalisiereAbiturNote(row.note)
  if (note) {
    if (NOTE.test(note)) daten.werte.note = note
    else fehler.push({ feld: 'note', text: `Abiturnote „${row.note.trim()}“ ist ungültig (1,0 bis 4,0, eine Nachkommastelle)` })
  }

  // ── Status ──
  // Leere Angaben werden nicht gesendet, damit vorhandene Werte erhalten bleiben
  const status = (feld: 'zugelassen' | 'bestanden' | 'zurueckgetreten', label: string): boolean | null => {
    const wert = row[feld].trim()
    const ja = parseJaNein(wert)
    if (wert && ja === null) fehler.push({ feld, text: `${label}: „${wert}“ ist kein J/N-Wert` })
    return ja
  }
  const zugelassen = status('zugelassen', 'Zugelassen')
  const bestanden = status('bestanden', 'Bestanden')
  const zurueckgetreten = status('zurueckgetreten', 'Zurückgetreten')
  if (bestanden && !zugelassen) fehler.push({ feld: 'bestanden', text: 'Bestanden setzt die Zulassung voraus' })
  if (bestanden && zurueckgetreten) fehler.push({ feld: 'zurueckgetreten', text: 'Zurückgetreten und bestanden schließen sich aus' })
  if (zurueckgetreten) daten.werte.block1Zulassung = 'R'
  else if (zugelassen !== null) daten.werte.block1Zulassung = zugelassen ? '+' : '-'
  if (bestanden !== null) daten.werte.hatBestanden = bestanden

  // ── Abschnitt ── (nur prüfbar, wenn der Schüler zugeordnet ist)
  row._abschnittAbweichung = !!abschnitt && 'abweichendVon' in abschnitt
  row._abschnitt = !abschnitt ? ''
    : !row._abschnittAbweichung ? abschnitt.label
      : `${abschnitt.label} (vorhanden${abschnitt.abweichendVon ? `, nicht ${abschnitt.abweichendVon}` : ''})`
  if (row._schuelerId !== null) {
    if (abschnitt === undefined) fehler.push({ feld: '_abschnitt', text: 'Lernabschnitte oder Abiturdaten des Schülers konnten nicht geladen werden' })
    else if (abschnitt === null) fehler.push({ feld: '_abschnitt', text: 'Der Schüler hat in seinem letzten Jahrgang noch keinen Lernabschnitt in einem 2. Halbjahr' })
    else daten.idSchuljahresabschnitt = abschnitt.id
  }

  return { daten, fehler }
}
