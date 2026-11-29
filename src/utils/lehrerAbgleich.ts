/** Zuordnung von Importzeilen zu Lehrkräften */
import type { LehrkraftListEntry } from '@/services/svwsService'
import type { PersonImportZeile } from '@/models/PersonImport'
import { norm, type FeldFehler } from '@/utils/schuelerAbgleich'

/**
 * Zuordnung über die Lehrer-ID, sonst über das Kürzel, sonst über Nachname und Vorname (die Lehrerliste
 * enthält kein Geburtsdatum). Zusätzliche Angaben müssen zur gefundenen Lehrkraft passen, damit ein
 * Tippfehler in ID oder Kürzel nicht unbemerkt bleibt.
 */
export function pruefeLehrer(row: PersonImportZeile, liste: LehrkraftListEntry[]): FeldFehler[] {
  const id = row.personId.trim()
  const kuerzel = norm(row.kuerzel)
  const nachname = norm(row.nachname)
  const vorname = norm(row.vorname)
  const fehlschlag = (status: PersonImportZeile['_lookupStatus'], feld: string, text: string): FeldFehler[] => {
    row._lookupStatus = status
    row._personId = null
    return [{ feld, text }]
  }

  if (!id && !kuerzel && !(nachname && vorname)) {
    return fehlschlag('not_found', 'kuerzel', 'Lehrkraft fehlt: Kürzel, Lehrer-ID oder Nachname und Vorname angeben')
  }

  const passtName = (l: LehrkraftListEntry) =>
    (!nachname || norm(l.nachname) === nachname) && (!vorname || norm(l.vorname) === vorname)
  const treffer = liste.filter(l =>
    id ? String(l.id) === id : kuerzel ? norm(l.kuerzel) === kuerzel : passtName(l))
  const feld = id ? 'personId' : kuerzel ? 'kuerzel' : 'nachname'
  const gesucht = id ? `Lehrer-ID ${id}` : kuerzel ? `Kürzel „${row.kuerzel.trim()}“` : `${row.nachname.trim()}, ${row.vorname.trim()}`

  if (treffer.length === 0) return fehlschlag('not_found', feld, `Keine Lehrkraft gefunden: ${gesucht}`)
  if (treffer.length > 1) return fehlschlag('ambiguous', feld, `Lehrkraft nicht eindeutig: ${gesucht} – bitte Kürzel oder Lehrer-ID angeben`)

  const [lehrer] = treffer
  if (!passtName(lehrer) || (kuerzel && norm(lehrer.kuerzel) !== kuerzel)) {
    return fehlschlag('mismatch', feld, `Angaben passen nicht zur Lehrkraft mit ${gesucht}`)
  }
  row._lookupStatus = 'ok'
  row._personId = lehrer.id
  return []
}
