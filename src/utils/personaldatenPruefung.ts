import { PERSONALDATEN_FELDER, type PersonaldatenImportRow } from '@/models/PersonImport'
import type { LehrerGrundKataloge } from '@/services/katalogService'
import type { FeldFehler } from '@/utils/schuelerAbgleich'

type GrundFeld = 'zugangsgrund' | 'abgangsgrund'

/** kataloge = null, solange nichts geladen ist; die Gründe werden dann noch nicht geprüft */
export function pruefePersonaldaten(row: PersonaldatenImportRow, kataloge: LehrerGrundKataloge | null): FeldFehler[] {
  const fehler: FeldFehler[] = []
  for (const { key, label, art, maxLaenge } of PERSONALDATEN_FELDER) {
    const wert = row[key].trim()
    if (!wert) continue
    if (art === 'datum') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(wert)) fehler.push({ feld: key, text: `${label}: „${wert}" ist kein gültiges Datum` })
    } else if (art === 'grund') {
      if (kataloge && !kataloge[key as GrundFeld].has(wert.toLowerCase())) {
        fehler.push({ feld: key, text: `${label} „${wert}" unbekannt` })
      }
    } else if (wert.length > maxLaenge) {
      fehler.push({ feld: key, text: `${label}: höchstens ${maxLaenge} Zeichen` })
    }
  }
  if (PERSONALDATEN_FELDER.every(f => !row[f.key].trim())) {
    fehler.push({ feld: 'kuerzel', text: 'Keine Personaldaten angegeben' })
  }
  return fehler
}

/** Leere Zellen werden nicht gesendet, damit vorhandene Werte erhalten bleiben */
export function personaldatenPatch(row: PersonaldatenImportRow, kataloge: LehrerGrundKataloge): Record<string, string> {
  const patch: Record<string, string> = {}
  for (const { key, art } of PERSONALDATEN_FELDER) {
    const wert = row[key].trim()
    if (!wert) continue
    // Der Server vergleicht die Kürzel der Gründe mit Groß-/Kleinschreibung
    patch[key] = art === 'grund' ? kataloge[key as GrundFeld].get(wert.toLowerCase()) ?? wert : wert
  }
  return patch
}
