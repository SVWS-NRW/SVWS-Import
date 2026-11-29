import { STUNDENARTEN, type AbschnittsdatenImportRow, type EintragArt, type LehrerAbschnittBezug, type LehrerEintragImportRow } from '@/models/LehrerAbschnitt'
import { resolveHistorisierteId, type HistorisierterKatalog, type LehrerAbschnittKataloge } from '@/services/katalogService'
import { resolveKatalogEintrag, type FeldFehler, type KatalogVerzeichnis } from '@/utils/schuelerAbgleich'
import type { Schuljahresabschnitt } from '@/models/Schule'

export interface AbschnittsdatenKataloge {
  abschnitte: Schuljahresabschnitt[]
  asd: LehrerAbschnittKataloge
  /** Statistik-Schulnummern aus dem Schulenkatalog */
  schulnummern: Set<string>
}

export interface LehrerEintragKataloge {
  abschnitte: Schuljahresabschnitt[]
  asd: LehrerAbschnittKataloge
  funktionen: KatalogVerzeichnis
}

/** Bis zu vier Vor- und zwei Nachkommastellen, Komma oder Punkt; sonst null */
export function parseStunden(raw: string): number | null {
  const wert = raw.trim()
  return /^\d{1,4}([.,]\d{1,2})?$/.test(wert) ? Number(wert.replace(',', '.')) : null
}

/** abschnitte = null, solange nichts geladen ist */
function pruefeAbschnitt(row: LehrerAbschnittBezug, abschnitte: Schuljahresabschnitt[] | null): FeldFehler[] {
  const fehler: FeldFehler[] = []
  const jahr = row.schuljahr.trim()
  const nr = row.abschnitt.trim()
  if (!/^\d{4}$/.test(jahr)) fehler.push({ feld: 'schuljahr', text: 'Schuljahr fehlt oder ist ungültig (z. B. 2026)' })
  if (!/^\d+$/.test(nr))     fehler.push({ feld: 'abschnitt', text: 'Abschnitt fehlt oder ist ungültig (z. B. 1)' })
  row._idSchuljahresabschnitt = abschnitte?.find(a => a.schuljahr === Number(jahr) && a.abschnitt === Number(nr))?.id ?? null
  if (abschnitte && fehler.length === 0 && row._idSchuljahresabschnitt === null) {
    fehler.push({ feld: 'abschnitt', text: `Schuljahresabschnitt ${jahr}/${nr} ist im SVWS-Server nicht vorhanden` })
  }
  return fehler
}

/** Löst ein Katalogkürzel im Schuljahr der Zeile auf; ohne gültiges Schuljahr wird nicht geprüft */
function loeseKuerzel(
  wert: string, katalog: HistorisierterKatalog, schuljahr: string, feld: string, label: string, fehler: FeldFehler[],
): number | undefined {
  if (!wert.trim() || !/^\d{4}$/.test(schuljahr.trim())) return undefined
  const id = resolveHistorisierteId(katalog, wert, Number(schuljahr))
  if (id === null) {
    fehler.push({ feld, text: `${label} „${wert.trim()}“ ist im Schuljahr ${schuljahr.trim()} nicht gültig` })
    return undefined
  }
  return id
}

const ABSCHNITT_WERTE = ['pflichtstundensoll', 'rechtsverhaeltnis', 'beschaeftigungsart', 'einsatzstatus', 'stammschulnummer'] as const

export function pruefeAbschnittsdaten(row: AbschnittsdatenImportRow, kataloge: AbschnittsdatenKataloge | null): FeldFehler[] {
  const fehler = pruefeAbschnitt(row, kataloge?.abschnitte ?? null)
  row._ids = {}
  if (row.pflichtstundensoll.trim() && parseStunden(row.pflichtstundensoll) === null) {
    fehler.push({ feld: 'pflichtstundensoll', text: `Pflichtstundensoll: „${row.pflichtstundensoll}“ ist keine gültige Stundenzahl` })
  }
  const nummer = row.stammschulnummer.trim()
  if (nummer.length > 6) fehler.push({ feld: 'stammschulnummer', text: 'Stammschulnummer: höchstens 6 Zeichen' })
  else if (nummer && kataloge && !kataloge.schulnummern.has(nummer)) {
    fehler.push({ feld: 'stammschulnummer', text: `Stammschulnummer ${nummer} steht nicht im Schulenkatalog` })
  }
  if (kataloge) {
    for (const [feld, label, katalog, ziel] of [
      ['rechtsverhaeltnis', 'Rechtsverhältnis', kataloge.asd.rechtsverhaeltnisse, 'idRechtsverhaeltnis'],
      ['beschaeftigungsart', 'Beschäftigungsart', kataloge.asd.beschaeftigungsarten, 'idBeschaeftigungsart'],
      ['einsatzstatus', 'Einsatzstatus', kataloge.asd.einsatzstatus, 'idEinsatzstatus'],
    ] as const) {
      const id = loeseKuerzel(row[feld], katalog, row.schuljahr, feld, label, fehler)
      if (id !== undefined) row._ids[ziel] = id
    }
  }
  if (ABSCHNITT_WERTE.every(f => !row[f].trim())) fehler.push({ feld: 'pflichtstundensoll', text: 'Keine Abschnittsdaten angegeben' })
  return fehler
}

/** Leere Zellen werden nicht gesendet, damit vorhandene Werte erhalten bleiben */
export function abschnittsdatenPatch(row: AbschnittsdatenImportRow): Record<string, string | number> {
  const patch: Record<string, string | number> = { ...row._ids }
  const soll = parseStunden(row.pflichtstundensoll)
  if (soll !== null) patch.pflichtstundensoll = soll
  if (row.stammschulnummer.trim()) patch.stammschulnummer = row.stammschulnummer.trim()
  return patch
}

export function parseEintragArt(raw: string): EintragArt | null {
  const wert = raw.trim().toLowerCase()
  if (wert === 'funktion') return 'funktion'
  return STUNDENARTEN.find(s => s.art === wert)?.art ?? null
}

export function pruefeLehrerEintrag(row: LehrerEintragImportRow, kataloge: LehrerEintragKataloge | null): FeldFehler[] {
  const fehler = pruefeAbschnitt(row, kataloge?.abschnitte ?? null)
  row._art = parseEintragArt(row.art)
  row._idGrund = null
  if (!row._art) {
    fehler.push({ feld: 'art', text: row.art.trim()
      ? `Art „${row.art.trim()}“ unbekannt (Anrechnung, Mehrleistung, Minderleistung oder Funktion)`
      : 'Art fehlt' })
    return fehler
  }

  if (row._art === 'funktion') {
    if (row.anzahl.trim()) fehler.push({ feld: 'anzahl', text: 'Bei Funktionen bleibt die Anzahl leer' })
    if (!row.grund.trim() && !row.idFunktion.trim()) fehler.push({ feld: 'grund', text: 'Funktion fehlt' })
    else if (kataloge) {
      const treffer = resolveKatalogEintrag(kataloge.funktionen, row.idFunktion, row.grund, 'Funktion', { id: 'idFunktion', name: 'grund' })
      if ('id' in treffer) row._idGrund = treffer.id
      else fehler.push(treffer)
    }
    return fehler
  }

  if (parseStunden(row.anzahl) === null) {
    fehler.push({ feld: 'anzahl', text: row.anzahl.trim() ? `Anzahl: „${row.anzahl}“ ist keine gültige Stundenzahl` : 'Anzahl fehlt' })
  }
  if (!row.grund.trim()) fehler.push({ feld: 'grund', text: 'Grund fehlt' })
  else if (kataloge) {
    const label = STUNDENARTEN.find(s => s.art === row._art)!.label
    row._idGrund = loeseKuerzel(row.grund, kataloge.asd.gruende[row._art], row.schuljahr, 'grund', `${label}sgrund`, fehler) ?? null
  }
  return fehler
}
