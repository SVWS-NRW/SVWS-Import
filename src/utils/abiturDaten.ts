/** Umsetzung der Dateiangaben in die Abiturdaten des Servers (GET/PUT /abitur/schueler/{id}) */
import type {
  AbiturDetails, AbiturFachWerte, AbiturImport, AbiturKopfWerte, SchuelerAbitur, SchuelerAbiturFach, SchuelerAbiturFachHalbjahr,
} from '@/models/SchuelerAbitur'
import { parseJaNein } from '@/utils/jaNein'

/** „2.3“ → „2,3“, „2“ → „2,0“; Unverständliches bleibt stehen und fällt in der Prüfung auf */
export function normalisiereAbiturNote(raw: string): string {
  const note = raw.trim().replace('.', ',')
  return /^[1-4]$/.test(note) ? `${note},0` : note
}

/** Liest eine Spalte der Importzeile; Spaltennamen ohne Leerzeichen, „_“ und „-“ in Kleinbuchstaben */
type Spaltenwerte = (...keys: string[]) => string

const KURSARTEN = ['LK', 'GK', 'ZK', 'PJK', 'VTF']
/** Delphi-Spaltenendung → Halbjahr */
const HALBJAHRE = [['111', 'EF.1'], ['112', 'EF.2'], ['121', 'Q1.1'], ['122', 'Q1.2'], ['131', 'Q2.1'], ['132', 'Q2.2']] as const

/** Liest typisierte Werte; leere Zellen bleiben undefined, unverständliche werden gemeldet */
function leser(t: Spaltenwerte) {
  const fehler: string[] = []
  const melde = (spalte: string, wert: string) => { fehler.push(`Spalte „${spalte}“: „${wert}“ ist ungültig`) }
  const text = (spalte: string) => t(spalte) || undefined
  const zahl = (spalte: string, ...alias: string[]) => {
    const wert = t(spalte, ...alias)
    if (!wert) return undefined
    const n = Number(wert.replace(',', '.'))
    if (Number.isFinite(n)) return n
    melde(spalte, wert)
    return undefined
  }
  /** Ja/Nein der CSV; auch + und - wie in Schild */
  const jaNein = (spalte: string) => {
    const wert = t(spalte)
    if (!wert) return undefined
    const ja = wert === '+' ? true : wert === '-' ? false : parseJaNein(wert)
    if (ja !== null) return ja
    melde(spalte, wert)
    return undefined
  }
  /** Schild speichert Ja/Nein als + und - */
  const plusMinus = (spalte: string) => {
    const wert = t(spalte)
    if (!wert) return undefined
    if (wert === '+' || wert === '-') return wert === '+'
    melde(spalte, wert)
    return undefined
  }
  return { fehler, melde, text, zahl, plusMinus, jaNein }
}

const ohneLeere = <T extends object>(werte: T): T =>
  Object.fromEntries(Object.entries(werte).filter(([, wert]) => wert !== undefined)) as T

/** Ergebnisse aus SchuelerAbitur.dat. Zulassung, Bestanden und Gesamtnote stehen in der Importzeile selbst. */
export function delphiKopf(t: Spaltenwerte): Pick<AbiturDetails, 'werte' | 'fehler'> {
  const { fehler, melde, text, zahl, plusMinus } = leser(t)
  let bll: string | undefined = t('bllart').toUpperCase()
  if (!bll || bll === '-') bll = undefined
  else if (!['K', 'P', 'E'].includes(bll)) { melde('BLL-Art', bll); bll = undefined }

  const werte: AbiturKopfWerte = {
    facharbeitFach: text('fafach'),
    facharbeitNotenpunkte: zahl('fapunkte'),
    projektkursThema: text('themapjk'),
    fremdspracheSekIManuellGeprueft: plusMinus('fs2sekimanuell'),
    block1AnzahlKurse: zahl('kursei'),
    block1DefiziteGesamt: zahl('defizitei'),
    block1Defizite0Punkte: zahl('anzahlkurse0'),
    block1PunktSummeNormiert: zahl('punktsummei'),
    block1NotenpunkteDurchschnitt: zahl('durchschnitti'),
    block1PunktSummeGK: zahl('summegk'),
    block1PunktSummeLK: zahl('summelk'),
    besondereLernleistungArt: bll,
    besondereLernleistungNotenpunkte: zahl('bllpunkte'),
    besondereLernleistungThema: text('themabll'),
    block2PunktSumme: zahl('punktsummeii'),
    block2DefiziteGesamt: zahl('defiziteii'),
    block2DefiziteLK: zahl('lkdefiziteii'),
    gesamtPunkte: zahl('gesamtpunktzahl'),
    verbesserungAbPunktzahl: zahl('notensprung'),
    // Der Export schreibt die Spalte als „FehlendePunkzzahl“
    verbesserungBenoetigtePunkte: zahl('fehlendepunkzzahl', 'fehlendepunktzahl'),
  }
  return { werte: ohneLeere(werte), fehler }
}

/** Belegte Halbjahre; spalten liefert die Spaltennamen zur Delphi-Endung des Halbjahres */
function leseHalbjahre(
  t: Spaltenwerte,
  { melde, zahl }: Pick<ReturnType<typeof leser>, 'melde' | 'zahl'>,
  spalten: (delphiEndung: string, halbjahr: string) => Record<'art' | 'punkte' | 'stunden' | 'markierung', string>,
): SchuelerAbiturFachHalbjahr[] {
  const halbjahre: SchuelerAbiturFachHalbjahr[] = []
  for (const [endung, halbjahr] of HALBJAHRE) {
    const s = spalten(endung, halbjahr)
    const art = t(s.art).toUpperCase()
    if (!art || art === '-') continue
    // Ältere Daten führen bei Leistungskursen die Belegungsart L
    const belegungsart = art === 'L' ? 'S' : art
    if (belegungsart !== 'S' && belegungsart !== 'M') melde(s.art, art)
    const punkte = t(s.punkte).toUpperCase()
    if (punkte && !/^(0?\d|1[0-5]|AT)$/.test(punkte)) melde(s.punkte, punkte)
    const qPhase = !halbjahr.startsWith('EF')
    const markierung = qPhase ? t(s.markierung) || undefined : undefined
    if (markierung && !['+', '-', '/'].includes(markierung)) melde(s.markierung, markierung)
    halbjahre.push({
      halbjahr,
      belegungsart,
      notenpunkte: punkte || null,
      wochenstunden: qPhase ? zahl(s.stunden) ?? null : null,
      markierung: markierung ?? null,
    })
  }
  return halbjahre
}

/** Ergebnisse aus den CSV-Spalten; Note, Zulassung und Bestanden stehen in der Importzeile selbst */
export function csvKopf(t: Spaltenwerte): Pick<AbiturDetails, 'werte' | 'fehler'> {
  const { fehler, melde, text, zahl, jaNein } = leser(t)
  const bll = t('bllart').toUpperCase() || undefined
  if (bll && !['K', 'P', 'E'].includes(bll)) melde('bllArt', bll)

  const werte: AbiturKopfWerte = {
    fehlstundenSumme: zahl('fehlstunden'),
    fehlstundenSummeUnentschuldigt: zahl('fehlstundenunentschuldigt'),
    facharbeitFach: text('facharbeitfach'),
    facharbeitNotenpunkte: zahl('facharbeitpunkte'),
    projektkursThema: text('projektkursthema'),
    fremdspracheSekIManuellGeprueft: jaNein('fremdsprachesekigeprueft'),
    block1AnzahlKurse: zahl('block1kurse'),
    block1DefiziteGesamt: zahl('block1defizite'),
    block1DefiziteLK: zahl('block1defizitelk'),
    block1Defizite0Punkte: zahl('block1defizite0punkte'),
    block1PunktSummeNormiert: zahl('block1punkte'),
    block1NotenpunkteDurchschnitt: zahl('block1durchschnitt'),
    block1PunktSummeGK: zahl('block1punktegk'),
    block1PunktSummeLK: zahl('block1punktelk'),
    besondereLernleistungArt: bll,
    besondereLernleistungNotenpunkte: zahl('bllpunkte'),
    besondereLernleistungThema: text('bllthema'),
    block2PunktSumme: zahl('block2punkte'),
    block2DefiziteGesamt: zahl('block2defizite'),
    block2DefiziteLK: zahl('block2defizitelk'),
    gesamtPunkte: zahl('gesamtpunkte'),
    verbesserungAbPunktzahl: zahl('verbesserungabpunktzahl'),
    verbesserungBenoetigtePunkte: zahl('verbesserungpunkte'),
  }
  return { werte: ohneLeere(werte), fehler }
}

/** Angaben eines Faches aus den CSV-Spalten */
export function csvFach(t: Spaltenwerte): { werte: AbiturFachWerte; fehler: string[] } {
  const { fehler, melde, zahl, jaNein } = leser(t)
  const kursart = t('kursart').toUpperCase()
  if (kursart && !KURSARTEN.includes(kursart)) melde('kursart', kursart)

  // Spalten ef1_art, ef1_punkte, q11_art, q11_punkte, q11_stunden, q11_markierung …
  const spalten = (_: string, halbjahr: string) => {
    const hj = halbjahr.replace('.', '').toLowerCase()
    return { art: `${hj}art`, punkte: `${hj}punkte`, stunden: `${hj}stunden`, markierung: `${hj}markierung` }
  }
  for (const [endung, halbjahr] of HALBJAHRE) {
    const s = spalten(endung, halbjahr)
    if (!t(s.art) && (t(s.punkte) || t(s.stunden) || t(s.markierung))) fehler.push(`${halbjahr}: Belegungsart (M oder S) fehlt`)
  }
  const halbjahre = leseHalbjahre(t, { melde, zahl }, spalten)

  const werte: AbiturFachWerte = {
    kursart: kursart || undefined,
    facharbeitNotenpunkte: zahl('fachfacharbeitpunkte'),
    facharbeitFuerBerechnung: jaNein('fachfacharbeitwertung'),
    block1PunktSumme: zahl('zulassungpunkte'),
    block1NotenpunkteDurchschnitt: zahl('zulassungdurchschnitt'),
    block2Notenpunkte: zahl('pruefungpunkte'),
    block2PunkteZwischenstand: zahl('pruefungzwischenstand'),
    block2MuendlichePruefungAbweichung: jaNein('mdlabweichung'),
    block2MuendlichePruefungBestehen: jaNein('mdlbestehen'),
    block2MuendlichePruefungFreiwillig: jaNein('mdlfreiwillig'),
    block2MuendlichePruefungReihenfolge: zahl('mdlreihenfolge'),
    block2MuendlichePruefungNotenpunkte: zahl('mdlpunkte'),
    block2Punkte: zahl('pruefunggesamt'),
    halbjahre: halbjahre.length ? halbjahre : undefined,
  }
  return { werte: ohneLeere(werte), fehler }
}

/** Halbjahre der Datei über die vorhandenen legen; nicht genannte Halbjahre und Angaben bleiben */
function ergaenzeHalbjahre(alt: SchuelerAbiturFachHalbjahr[], neu: SchuelerAbiturFachHalbjahr[]): SchuelerAbiturFachHalbjahr[] {
  const map = new Map(alt.map(h => [h.halbjahr, h]))
  for (const h of neu) {
    const angaben = Object.fromEntries(Object.entries(h).filter(([, wert]) => wert !== null)) as SchuelerAbiturFachHalbjahr
    map.set(h.halbjahr, { ...h, ...map.get(h.halbjahr), ...angaben })
  }
  return HALBJAHRE.flatMap(([, halbjahr]) => map.get(halbjahr) ?? [])
}

/** Angaben eines Faches aus SchuelerAbiFaecher.dat */
export function delphiFach(t: Spaltenwerte): { werte: AbiturFachWerte; fehler: string[] } {
  const { fehler, melde, zahl, plusMinus } = leser(t)
  const kursart = t('kursart').toUpperCase()
  if (kursart && !KURSARTEN.includes(kursart)) melde('Kursart', kursart)

  const halbjahre = leseHalbjahre(t, { melde, zahl }, (spalte) => ({
    art: `s${spalte}`, punkte: `p${spalte}`, stunden: `w${spalte}`, markierung: `r${spalte}`,
  }))

  const werte: AbiturFachWerte = {
    kursart: kursart || undefined,
    facharbeitNotenpunkte: zahl('pfa'),
    facharbeitFuerBerechnung: plusMinus('rfa'),
    block1PunktSumme: zahl('zulassung'),
    block1NotenpunkteDurchschnitt: zahl('durchschnitt'),
    block2Notenpunkte: zahl('abipruefergebnis'),
    block2PunkteZwischenstand: zahl('zwischenstand'),
    block2MuendlichePruefungAbweichung: plusMinus('mdlpflichtpruefung'),
    block2MuendlichePruefungBestehen: plusMinus('mdlbestpruefung'),
    block2MuendlichePruefungFreiwillig: plusMinus('mdlfreiwpruefung'),
    block2MuendlichePruefungReihenfolge: zahl('mdlprueffolge'),
    block2MuendlichePruefungNotenpunkte: zahl('mdlpruefergebnis'),
    block2Punkte: zahl('abiergebnis'),
    halbjahre,
  }
  return { werte: ohneLeere(werte), fehler }
}

/**
 * Body für PUT. Weil der Server vollständig ersetzt, bleiben vorhandene Werte erhalten, zu denen die Datei
 * nichts angibt. Vorhandene Fächer, die die Datei nicht nennt, bleiben ohne Abiturfachnummer erhalten,
 * außer die Datei nennt alle Fächer des Schülers.
 */
export function baueAbiturdaten(idSchueler: number, daten: AbiturImport, bestand: SchuelerAbitur | null): SchuelerAbitur {
  const vorhanden = new Map((bestand?.faecher ?? []).map(f => [f.idFach, f]))
  const faecher: SchuelerAbiturFach[] = daten.faecher.map(({ idFach, abiturFach, werte }) => {
    const alt = vorhanden.get(idFach)
    vorhanden.delete(idFach)
    return {
      ...alt,
      ...werte,
      idFach,
      abiturFach,
      kursart: werte.kursart ?? alt?.kursart ?? (abiturFach !== null && abiturFach <= 2 ? 'LK' : 'GK'),
      // Nennt die Datei alle Fächer (Delphi), ersetzt sie auch die Halbjahre, sonst ergänzt sie diese
      halbjahre: !werte.halbjahre ? alt?.halbjahre ?? []
        : daten.alleFaecher ? werte.halbjahre : ergaenzeHalbjahre(alt?.halbjahre ?? [], werte.halbjahre),
    }
  })
  if (!daten.alleFaecher) {
    for (const alt of vorhanden.values()) faecher.push({ ...alt, abiturFach: null, kursart: alt.kursart ?? 'GK' })
  }
  const note = daten.werte.note ?? bestand?.note
  return {
    ...bestand,
    ...daten.werte,
    idSchueler,
    idSchuljahresabschnitt: daten.idSchuljahresabschnitt,
    note: note ? normalisiereAbiturNote(note) : null,
    faecher,
  }
}
