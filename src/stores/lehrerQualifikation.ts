/** Import von Lehrämtern, Lehrbefähigungen, Fachrichtungen und Unterrichtsfächern der Lehrkräfte */
import { acceptHMRUpdate } from 'pinia'
import { fetchFaecher, sendeLehramtAuftrag, sendeUnterrichtsfach } from '@/services/svwsService'
import { fetchLehrerQualifikationKataloge } from '@/services/katalogService'
import type { LehramtImportRow, UnterrichtsfachImportRow } from '@/models/LehrerQualifikation'
import { definePersonImportStore } from '@/stores/personImport'
import { lehrerAbgleich } from '@/stores/personAbgleich'
import { useSchuleStore } from '@/stores/schule'
import { buildKatalogVerzeichnis } from '@/utils/schuelerAbgleich'
import { pruefeLehramt, pruefeUnterrichtsfach, unterrichtsfachDaten } from '@/utils/lehrerQualifikationPruefung'

export const useLehraemterStore = definePersonImportStore<LehramtImportRow, 'lehrerLehraemter'>(
  'lehrerLehraemter',
  {
    person: lehrerAbgleich,
    offline: row => pruefeLehramt(row, null),
    async lade() {
      const schule = useSchuleStore()
      if (!schule.loaded) await schule.fetch()
      const schuljahr = schule.abschnittForId(schule.aktuellerAbschnittId ?? -1)?.schuljahr ?? new Date().getFullYear()
      const kataloge = await fetchLehrerQualifikationKataloge(schuljahr)
      return {
        pruefe: row => pruefeLehramt(row, kataloge),
        doppeltSchluessel: row => row._personId === null || !row._auftrag ? null : {
          schluessel: `${row._personId}|${row._auftrag.lehramt.id}|${row._auftrag.art}|${row._auftrag.eintrag?.id ?? ''}`,
          fehler: { feld: 'art', text: 'Doppelte Zeile für Lehrkraft, Lehramt und Eintrag' },
        },
        sende: async (row, idLehrer) => row._auftrag
          ? sendeLehramtAuftrag(idLehrer, row._auftrag)
          : { success: false, error: 'Zeile ist nicht vollständig zugeordnet' },
      }
    },
  },
)

export const useUnterrichtsfaecherStore = definePersonImportStore<UnterrichtsfachImportRow, 'lehrerUnterrichtsfaecher'>(
  'lehrerUnterrichtsfaecher',
  {
    person: lehrerAbgleich,
    offline: row => pruefeUnterrichtsfach(row, null),
    datumsFelder: ['gueltigVon', 'gueltigBis'],
    async lade() {
      const faecher = buildKatalogVerzeichnis(
        (await fetchFaecher()).map(f => ({ id: f.id, namen: [f.kuerzel, f.bezeichnung as string | null | undefined] })))
      return {
        pruefe: row => pruefeUnterrichtsfach(row, faecher),
        doppeltSchluessel: row => row._personId === null || row._idFach === null ? null : {
          schluessel: `${row._personId}|${row._idFach}`,
          fehler: { feld: 'fach', text: 'Doppelte Zeile für Lehrkraft und Fach' },
        },
        sende: async (row, idLehrer) => row._idFach === null
          ? { success: false, error: 'Fach nicht zugeordnet' }
          : sendeUnterrichtsfach(idLehrer, row._idFach, unterrichtsfachDaten(row)),
      }
    },
  },
)

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useLehraemterStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useUnterrichtsfaecherStore, import.meta.hot))
}
