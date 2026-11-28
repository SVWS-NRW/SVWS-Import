/** Import der schuljahresabschnittsbezogenen Daten von Lehrkräften */
import { acceptHMRUpdate } from 'pinia'
import { fetchSchulinterneFunktionen, fetchStatistikSchulnummern, sendeAbschnittsdaten, sendeLehrerEintrag } from '@/services/svwsService'
import { fetchLehrerAbschnittKataloge } from '@/services/katalogService'
import type { AbschnittsdatenImportRow, LehrerEintragImportRow } from '@/models/LehrerAbschnitt'
import { definePersonImportStore } from '@/stores/personImport'
import { lehrerAbgleich } from '@/stores/personAbgleich'
import { useSchuleStore } from '@/stores/schule'
import { buildKatalogVerzeichnis } from '@/utils/schuelerAbgleich'
import {
  abschnittsdatenPatch,
  parseStunden,
  pruefeAbschnittsdaten,
  pruefeLehrerEintrag,
  type AbschnittsdatenKataloge,
  type LehrerEintragKataloge,
} from '@/utils/lehrerAbschnittPruefung'

/** Immer neu laden: der Abschnitt kann nach dem Verbinden angelegt worden sein */
async function ladeAbschnitte() {
  const schuleStore = useSchuleStore()
  await schuleStore.fetch()
  return schuleStore.abschnitte
}

export const useLehrerAbschnittsdatenStore = definePersonImportStore<AbschnittsdatenImportRow, 'lehrerAbschnittsdaten'>(
  'lehrerAbschnittsdaten',
  {
    person: lehrerAbgleich,
    offline: row => pruefeAbschnittsdaten(row, null),
    async lade() {
      const [abschnitte, asd, schulnummern] = await Promise.all([
        ladeAbschnitte(), fetchLehrerAbschnittKataloge(), fetchStatistikSchulnummern(),
      ])
      const kataloge: AbschnittsdatenKataloge = { abschnitte, asd, schulnummern }
      return {
        pruefe: row => pruefeAbschnittsdaten(row, kataloge),
        doppeltSchluessel: row => row._personId === null || row._idSchuljahresabschnitt === null ? null : {
          schluessel: `${row._personId}|${row._idSchuljahresabschnitt}`,
          fehler: { feld: 'abschnitt', text: 'Doppelte Zeile für Lehrkraft und Abschnitt' },
        },
        sende: async (row, idLehrer) => row._idSchuljahresabschnitt === null
          ? { success: false, error: 'Schuljahresabschnitt nicht zugeordnet' }
          : sendeAbschnittsdaten(idLehrer, row._idSchuljahresabschnitt, abschnittsdatenPatch(row)),
      }
    },
  },
)

export const useLehrerEintraegeStore = definePersonImportStore<LehrerEintragImportRow, 'lehrerEintraege'>(
  'lehrerEintraege',
  {
    person: lehrerAbgleich,
    offline: row => pruefeLehrerEintrag(row, null),
    async lade() {
      const [abschnitte, asd, funktionen] = await Promise.all([
        ladeAbschnitte(), fetchLehrerAbschnittKataloge(), fetchSchulinterneFunktionen(),
      ])
      const kataloge: LehrerEintragKataloge = {
        abschnitte, asd,
        funktionen: buildKatalogVerzeichnis(funktionen.map(f => ({ id: f.id, namen: [f.bezeichnung] }))),
      }
      return {
        pruefe: row => pruefeLehrerEintrag(row, kataloge),
        doppeltSchluessel: row => row._personId === null || row._idSchuljahresabschnitt === null || row._idGrund === null ? null : {
          schluessel: `${row._personId}|${row._idSchuljahresabschnitt}|${row._art}|${row._idGrund}`,
          fehler: { feld: 'grund', text: 'Doppelte Zeile für Lehrkraft, Abschnitt, Art und Grund' },
        },
        sende: async (row, idLehrer) => row._idSchuljahresabschnitt === null || !row._art || row._idGrund === null
          ? { success: false, error: 'Zeile ist nicht vollständig zugeordnet' }
          : sendeLehrerEintrag(idLehrer, row._idSchuljahresabschnitt, row._art, row._idGrund, parseStunden(row.anzahl)),
      }
    },
  },
)

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useLehrerAbschnittsdatenStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useLehrerEintraegeStore, import.meta.hot))
}
