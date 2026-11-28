import {
  QUALIFIKATION_ARTEN,
  type LehramtImportRow,
  type QualifikationArt,
  type UnterrichtsfachImportRow,
} from '@/models/LehrerQualifikation'
import type { LehrerQualifikationKataloge, SchluesselKatalog } from '@/services/katalogService'
import { parseJaNein } from '@/utils/jaNein'
import { resolveKatalogEintrag, type FeldFehler, type KatalogVerzeichnis } from '@/utils/schuelerAbgleich'

export function parseQualifikationArt(raw: string): QualifikationArt | null {
  const wert = raw.trim().toLowerCase().replace('ä', 'ae')
  return wert in QUALIFIKATION_ARTEN ? wert as QualifikationArt : null
}

/** kataloge = null, solange nichts geladen ist */
export function pruefeLehramt(row: LehramtImportRow, kataloge: LehrerQualifikationKataloge | null): FeldFehler[] {
  const fehler: FeldFehler[] = []
  row._auftrag = null
  const art = parseQualifikationArt(row.art)
  if (!art) {
    fehler.push({ feld: 'art', text: row.art.trim()
      ? `Art „${row.art.trim()}“ unbekannt (Lehramt, Lehrbefähigung oder Fachrichtung)`
      : 'Art fehlt' })
  }
  if (!row.lehramt.trim()) fehler.push({ feld: 'lehramt', text: 'Lehramt fehlt' })
  if (art === 'lehramt' && row.schluessel.trim()) fehler.push({ feld: 'schluessel', text: 'Bei Art Lehramt bleibt der Schlüssel leer' })
  if (art && art !== 'lehramt' && !row.schluessel.trim()) fehler.push({ feld: 'schluessel', text: `Schlüssel der ${QUALIFIKATION_ARTEN[art]} fehlt` })
  if (!kataloge || !art) return fehler

  const loese = (wert: string, katalog: SchluesselKatalog, feld: string, label: string) => {
    if (!wert.trim()) return undefined
    const treffer = katalog.get(wert.trim().toUpperCase())
    if (!treffer) fehler.push({ feld, text: `${label} „${wert.trim()}“ unbekannt` })
    return treffer
  }
  const lehramt = loese(row.lehramt, kataloge.lehramt, 'lehramt', 'Lehramt')
  const eintrag = art === 'lehramt' ? undefined : loese(row.schluessel, kataloge[art], 'schluessel', QUALIFIKATION_ARTEN[art])
  const anerkennung = loese(row.anerkennung, kataloge.anerkennung[art], 'anerkennung', 'Anerkennungsgrund')
  if (fehler.length === 0 && lehramt) {
    row._auftrag = { art, lehramt, eintrag, idAnerkennungsgrund: anerkennung?.id }
  }
  return fehler
}

export function pruefeUnterrichtsfach(row: UnterrichtsfachImportRow, faecher: KatalogVerzeichnis | null): FeldFehler[] {
  const fehler: FeldFehler[] = []
  row._idFach = null
  if (!row.fach.trim() && !row.idFach.trim()) fehler.push({ feld: 'fach', text: 'Fach fehlt' })
  else if (faecher) {
    const treffer = resolveKatalogEintrag(faecher, row.idFach, row.fach, 'Fach', { id: 'idFach', name: 'fach' })
    if ('id' in treffer) row._idFach = treffer.id
    else fehler.push(treffer)
  }
  for (const [feld, label] of [['sek1', 'Sek I'], ['sek2', 'Sek II']] as const) {
    if (row[feld].trim() && parseJaNein(row[feld]) === null) fehler.push({ feld, text: `${label}: „${row[feld]}“ ist kein J/N-Wert` })
  }
  if (row.bemerkung.trim().length > 255) fehler.push({ feld: 'bemerkung', text: 'Bemerkung: höchstens 255 Zeichen' })
  const daten = ([['gueltigVon', 'Gültig von'], ['gueltigBis', 'Gültig bis']] as const).map(([feld, label]) => {
    const wert = row[feld].trim()
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(wert)
    if (wert && !ok) fehler.push({ feld, text: `${label}: „${wert}“ ist kein gültiges Datum` })
    return ok ? wert : null
  })
  if (daten[0] && daten[1] && daten[1] < daten[0]) fehler.push({ feld: 'gueltigBis', text: '„Gültig bis“ liegt vor „Gültig von“' })
  return fehler
}

/** Leere Zellen werden nicht gesendet, damit vorhandene Werte erhalten bleiben */
export function unterrichtsfachDaten(row: UnterrichtsfachImportRow): Record<string, string | boolean> {
  const daten: Record<string, string | boolean> = {}
  const sek1 = parseJaNein(row.sek1)
  const sek2 = parseJaNein(row.sek2)
  if (sek1 !== null) daten.istSek1 = sek1
  if (sek2 !== null) daten.istSek2 = sek2
  for (const feld of ['bemerkung', 'gueltigVon', 'gueltigBis'] as const) {
    if (row[feld].trim()) daten[feld] = row[feld].trim()
  }
  return daten
}
