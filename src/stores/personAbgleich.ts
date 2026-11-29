/** Wie Importzeilen Personen zugeordnet werden, für die Stores aus personImport.ts */
import { fetchSchuelerAktuell, fetchLehrkraefte } from '@/services/svwsService'
import type { PersonImportZeile } from '@/models/PersonImport'
import { buildSchuelerVerzeichnis, pruefeSchueler, type FeldFehler } from '@/utils/schuelerAbgleich'
import { pruefeLehrer } from '@/utils/lehrerAbgleich'

export interface PersonAbgleich {
  /** Lädt die Personen und liefert die Prüfung, die eine Zeile zuordnet (setzt _personId und _lookupStatus) */
  lade: () => Promise<(row: PersonImportZeile) => FeldFehler[]>
}

export const schuelerAbgleich: PersonAbgleich = {
  async lade() {
    const verzeichnis = buildSchuelerVerzeichnis(await fetchSchuelerAktuell(true))
    return (row) => {
      const zeile = {
        schuelerId: row.personId, nachname: row.nachname, vorname: row.vorname, geburtsdatum: row.geburtsdatum,
        _schuelerId: null as number | null, _lookupStatus: row._lookupStatus,
      }
      const fehler = pruefeSchueler(zeile, verzeichnis)
      row._personId = zeile._schuelerId
      row._lookupStatus = zeile._lookupStatus
      return fehler.map(f => (f.feld === 'schuelerId' ? { ...f, feld: 'personId' } : f))
    }
  },
}

export const lehrerAbgleich: PersonAbgleich = {
  async lade() {
    const liste = await fetchLehrkraefte()
    return (row) => pruefeLehrer(row, liste)
  },
}
