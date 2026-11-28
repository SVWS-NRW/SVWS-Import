/**
 * Prüfung der KAoA-Zeilen nach den Regeln des SVWS-Servers (SchuelerKAoAValidator) und Aufbau der Daten.
 * Alle Katalogeinträge gelten je Schuljahr.
 */
import type { KAoAImportRow, KAoAKataloge, KAoAEintrag } from '@/models/SchuelerKAoA'
import type { ImportDaten } from '@/models/SchuelerImportZeile'
import { norm, type FeldFehler } from '@/utils/schuelerAbgleich'

const MAX_LAENGE_BEMERKUNG = 255

/** „SBO 10.7.8“, „sbo10.7.8“ und „10.7.8“ meinen dasselbe */
const sboKuerzel = (v: string) => v.replace(/\s/g, '').toUpperCase().replace(/^SBO/, '')

const gueltig = (liste: KAoAEintrag[], schuljahr: number) =>
  liste.filter(e => (e.gueltigVon ?? -Infinity) <= schuljahr && schuljahr <= (e.gueltigBis ?? Infinity))

/** Kürzel hat Vorrang vor der Bezeichnung */
const findeWert = (liste: KAoAEintrag[], wert: string) =>
  liste.find(e => norm(e.kuerzel) === norm(wert)) ?? liste.find(e => norm(e.text) === norm(wert))

/** Lernabschnitt des Schülers im Schuljahresabschnitt der Zeile */
export interface KAoALernabschnitt {
  idSchuljahresabschnitt: number
  /** ASD-Kürzel des Jahrgangs, z. B. „09“ oder „EF“ */
  jahrgang: string
}

type Wertfeld = 'anschlussoption' | 'berufsfeld' | 'ebene4' | 'bemerkung'

const FELD_LABEL: Record<Wertfeld, string> = {
  anschlussoption: 'Anschlussoption',
  berufsfeld: 'Berufsfeld',
  ebene4: 'Ebene 4',
  bemerkung: 'Bemerkung',
}

/** Je Optionsart höchstens ein Wertfeld; bei „KEINE“ gar keines */
function wertfeld(optionsart: string | undefined): Wertfeld | null {
  switch (optionsart) {
    case 'ANSCHLUSSOPTION': return 'anschlussoption'
    case 'BERUFSFELD':      return 'berufsfeld'
    case 'SBO_EBENE_4':     return 'ebene4'
    case 'FREITEXT':
    case 'FREITEXT_BERUF':  return 'bemerkung'
    default:                return null
  }
}

export function pruefeKAoA(
  row: KAoAImportRow,
  kataloge: KAoAKataloge,
  /** null = kein Lernabschnitt vorhanden, undefined = noch nicht bekannt */
  lernabschnitt: KAoALernabschnitt | null | undefined,
): { daten: ImportDaten; fehler: FeldFehler[] } {
  const daten: ImportDaten = {}
  const fehler: FeldFehler[] = []
  const melde = (feld: string, text: string) => fehler.push({ feld, text })

  const schuljahrOk = /^\d{4}$/.test(row.schuljahr.trim())
  if (!schuljahrOk) melde('schuljahr', 'Schuljahr fehlt oder ist ungültig (z. B. 2026)')
  if (!/^[12]$/.test(row.abschnitt.trim())) melde('abschnitt', 'Abschnitt fehlt oder ist ungültig (1 oder 2)')
  if (!row.zusatzmerkmal.trim()) melde('zusatzmerkmal', 'Zusatzmerkmal fehlt')
  if (lernabschnitt) daten.idSchuljahresabschnitt = lernabschnitt.idSchuljahresabschnitt
  if (!schuljahrOk || !row.zusatzmerkmal.trim()) return { daten, fehler }

  const schuljahr = Number(row.schuljahr)
  const zusatzmerkmal = gueltig(kataloge.zusatzmerkmale, schuljahr)
    .find(z => sboKuerzel(z.kuerzel) === sboKuerzel(row.zusatzmerkmal))
  const merkmal = gueltig(kataloge.merkmale, schuljahr).find(m => m.bezeichner === zusatzmerkmal?.merkmal)
  const kategorie = gueltig(kataloge.kategorien, schuljahr).find(k => k.bezeichner === merkmal?.kategorie)
  if (!zusatzmerkmal || !merkmal || !kategorie) {
    melde('zusatzmerkmal', `Zusatzmerkmal „${row.zusatzmerkmal}" ist im Schuljahr ${schuljahr} nicht gültig`)
    return { daten, fehler }
  }
  daten.idKategorie = kategorie.id
  daten.idMerkmal = merkmal.id
  daten.idZusatzmerkmal = zusatzmerkmal.id

  if (lernabschnitt === null) {
    melde('abschnitt', `Beim Schüler gibt es im Abschnitt ${schuljahr}/${row.abschnitt} keinen Lernabschnitt`)
  } else if (lernabschnitt) {
    const jahrgang = gueltig(kataloge.jahrgaenge, schuljahr).find(j => norm(j.schluessel) === norm(lernabschnitt.jahrgang))
    if (!jahrgang) {
      melde('abschnitt', lernabschnitt.jahrgang
        ? `Jahrgang „${lernabschnitt.jahrgang}" des Lernabschnitts ist im Schuljahr ${schuljahr} nicht gültig`
        : 'Der Lernabschnitt des Schülers hat keinen Jahrgang')
    } else if (!kategorie.jahrgaenge?.includes(jahrgang.bezeichner)) {
      melde('zusatzmerkmal', `${kategorie.kuerzel} ist im Jahrgang ${jahrgang.schluessel} nicht zulässig`)
    } else {
      daten.idJahrgang = jahrgang.id
    }
  }

  const erlaubt = wertfeld(zusatzmerkmal.optionsart)
  for (const feld of Object.keys(FELD_LABEL) as Wertfeld[]) {
    if (feld !== erlaubt && row[feld].trim()) {
      melde(feld, `${FELD_LABEL[feld]} ist bei ${zusatzmerkmal.kuerzel} nicht möglich${erlaubt ? ` (dort: ${FELD_LABEL[erlaubt]})` : ''}`)
    }
  }
  if (erlaubt === 'bemerkung') {
    // Freitext ist wie im SVWS-Webclient keine Pflichtangabe
    const text = row.bemerkung.trim()
    if (text.length > MAX_LAENGE_BEMERKUNG) melde('bemerkung', `Bemerkung: höchstens ${MAX_LAENGE_BEMERKUNG} Zeichen`)
    else if (text) daten.bemerkung = text
    return { daten, fehler }
  }
  if (!erlaubt) return { daten, fehler }

  const wert = row[erlaubt].trim()
  if (!wert) {
    melde(erlaubt, `${FELD_LABEL[erlaubt]} fehlt (Pflicht bei ${zusatzmerkmal.kuerzel})`)
    return { daten, fehler }
  }
  if (erlaubt === 'anschlussoption') {
    const treffer = findeWert(gueltig(kataloge.anschlussoptionen, schuljahr)
      .filter(a => a.anzeigeZusatzmerkmal?.includes(zusatzmerkmal.bezeichner)), wert)
    if (treffer) daten.idAnschlussoption = treffer.id
    else melde(erlaubt, `Anschlussoption „${wert}" ist bei ${zusatzmerkmal.kuerzel} nicht möglich`)
  } else if (erlaubt === 'berufsfeld') {
    const treffer = findeWert(gueltig(kataloge.berufsfelder, schuljahr), wert)
    if (treffer) daten.idBerufsfeld = treffer.id
    else melde(erlaubt, `Berufsfeld „${wert}" unbekannt`)
  } else {
    const treffer = gueltig(kataloge.ebene4, schuljahr)
      .find(e => e.zusatzmerkmal === zusatzmerkmal.bezeichner && sboKuerzel(e.kuerzel) === sboKuerzel(wert))
    if (treffer) daten.idEbene4 = treffer.id
    else melde(erlaubt, `Ebene 4 „${wert}" passt nicht zu ${zusatzmerkmal.kuerzel}`)
  }
  return { daten, fehler }
}
