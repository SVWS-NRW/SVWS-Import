/** Import von Personaldaten vorhandener Lehrkräfte (PATCH /lehrer/{id}/personaldaten) */
import { acceptHMRUpdate } from 'pinia'
import { patchLehrerPersonaldaten } from '@/services/svwsService'
import { fetchLehrerGrundKataloge, type LehrerGrundKataloge } from '@/services/katalogService'
import type { PersonaldatenImportRow } from '@/models/PersonImport'
import { definePersonImportStore } from '@/stores/personImport'
import { lehrerAbgleich } from '@/stores/personAbgleich'
import { personaldatenPatch, pruefePersonaldaten } from '@/utils/personaldatenPruefung'

export const useLehrerPersonaldatenStore = definePersonImportStore<PersonaldatenImportRow, 'lehrerPersonaldaten'>(
  'lehrerPersonaldaten',
  {
    person: lehrerAbgleich,
    offline: row => pruefePersonaldaten(row, null),
    datumsFelder: ['zugangsdatum', 'abgangsdatum'],
    async lade() {
      const kataloge: LehrerGrundKataloge = await fetchLehrerGrundKataloge()
      return {
        pruefe: row => pruefePersonaldaten(row, kataloge),
        doppeltSchluessel: row => row._personId === null ? null : {
          schluessel: String(row._personId),
          fehler: { feld: 'kuerzel', text: 'Doppelte Zeile für die Lehrkraft' },
        },
        sende: (row, idLehrer) => patchLehrerPersonaldaten(idLehrer, personaldatenPatch(row, kataloge)),
      }
    },
  },
)

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useLehrerPersonaldatenStore, import.meta.hot))
}
