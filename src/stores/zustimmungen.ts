/**
 * Import von „Abgefragt“ und „Zugestimmt“ zu Einwilligungen und Lernplattformen von Schülern und
 * Lehrkräften. Die Importe unterscheiden sich nur in Personenzuordnung, Katalog und Endpunkt.
 */
import { acceptHMRUpdate } from 'pinia'
import {
  fetchEinwilligungsarten,
  fetchLernplattformKatalog,
  patchSchuelerEinwilligung,
  patchSchuelerLernplattform,
  patchLehrerEinwilligung,
  patchLehrerLernplattform,
  PERSONTYP_LEHRER,
  PERSONTYP_SCHUELER,
  type UploadResult,
} from '@/services/svwsService'
import { parseJaNein } from '@/models/SchuelerLernabschnitt'
import type { ZustimmungImportRow, Zustimmung } from '@/models/PersonImport'
import { definePersonImportStore } from '@/stores/personImport'
import { schuelerAbgleich, lehrerAbgleich, type PersonAbgleich } from '@/stores/personAbgleich'
import {
  buildKatalogVerzeichnis,
  resolveKatalogEintrag,
  type FeldFehler,
  type KatalogEintrag,
  type KatalogVerzeichnis,
} from '@/utils/schuelerAbgleich'

interface ZustimmungQuelle {
  person: PersonAbgleich
  /** Bezeichnung der Person in Meldungen */
  personLabel: string
  /** Bezeichnung des Katalogeintrags in Meldungen */
  eintragLabel: string
  ladeKatalog: () => Promise<KatalogEintrag[]>
  sende: (idPerson: number, idEintrag: number, zustimmung: Zustimmung) => Promise<UploadResult>
}

function defineZustimmungStore<Id extends string>(storeId: Id, quelle: ZustimmungQuelle) {
  function pruefe(row: ZustimmungImportRow, katalog: KatalogVerzeichnis | null): FeldFehler[] {
    const fehler: FeldFehler[] = []
    const mitEintragId = !!row.eintragId.trim()
    if (!mitEintragId && !row.eintrag.trim()) fehler.push({ feld: 'eintrag', text: `${quelle.eintragLabel} fehlt` })

    row._idEintrag = null
    if (katalog && (mitEintragId || row.eintrag.trim())) {
      const treffer = resolveKatalogEintrag(katalog, row.eintragId, row.eintrag, quelle.eintragLabel, { id: 'eintragId', name: 'eintrag' })
      if ('id' in treffer) row._idEintrag = treffer.id
      else fehler.push(treffer)
    }

    for (const [feld, label] of [['abgefragt', 'Abgefragt'], ['zugestimmt', 'Zugestimmt']] as const) {
      if (row[feld].trim() && parseJaNein(row[feld]) === null) fehler.push({ feld, text: `${label}: „${row[feld]}" ist kein J/N-Wert` })
    }
    if (!row.abgefragt.trim() && !row.zugestimmt.trim()) fehler.push({ feld: 'abgefragt', text: 'Weder „Abgefragt“ noch „Zugestimmt“ angegeben' })
    return fehler
  }

  return definePersonImportStore<ZustimmungImportRow, Id>(storeId, {
    person: quelle.person,
    offline: row => pruefe(row, null),
    async lade() {
      const katalog = buildKatalogVerzeichnis(await quelle.ladeKatalog())
      return {
        pruefe: row => pruefe(row, katalog),
        doppeltSchluessel: row => row._personId === null || row._idEintrag === null ? null : {
          schluessel: `${row._personId}|${row._idEintrag}`,
          fehler: { feld: 'eintrag', text: `Doppelte Zeile für ${quelle.personLabel} und ${quelle.eintragLabel}` },
        },
        sende: async (row, idPerson) => row._idEintrag === null
          ? { success: false, error: `${quelle.eintragLabel} nicht zugeordnet` }
          : quelle.sende(idPerson, row._idEintrag, {
              abgefragt:  parseJaNein(row.abgefragt) ?? undefined,
              zugestimmt: parseJaNein(row.zugestimmt) ?? undefined,
            }),
      }
    },
  })
}

const einwilligungsarten = (idPersonTyp: number) => async (): Promise<KatalogEintrag[]> =>
  (await fetchEinwilligungsarten(idPersonTyp)).map(a => ({ id: a.id, namen: [a.bezeichnung, a.schluessel] }))

const lernplattformen = async (): Promise<KatalogEintrag[]> =>
  (await fetchLernplattformKatalog()).map(l => ({ id: l.id, namen: [l.bezeichnung] }))

export const useEinwilligungenStore = defineZustimmungStore('einwilligungen', {
  person: schuelerAbgleich,
  personLabel: 'Schüler',
  eintragLabel: 'Einwilligungsart',
  ladeKatalog: einwilligungsarten(PERSONTYP_SCHUELER),
  sende: patchSchuelerEinwilligung,
})

export const useSchuelerLernplattformenStore = defineZustimmungStore('schuelerLernplattformen', {
  person: schuelerAbgleich,
  personLabel: 'Schüler',
  eintragLabel: 'Lernplattform',
  ladeKatalog: lernplattformen,
  sende: patchSchuelerLernplattform,
})

export const useLehrerEinwilligungenStore = defineZustimmungStore('lehrerEinwilligungen', {
  person: lehrerAbgleich,
  personLabel: 'Lehrkraft',
  eintragLabel: 'Einwilligungsart',
  ladeKatalog: einwilligungsarten(PERSONTYP_LEHRER),
  sende: patchLehrerEinwilligung,
})

export const useLehrerLernplattformenStore = defineZustimmungStore('lehrerLernplattformen', {
  person: lehrerAbgleich,
  personLabel: 'Lehrkraft',
  eintragLabel: 'Lernplattform',
  ladeKatalog: lernplattformen,
  sende: patchLehrerLernplattform,
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useEinwilligungenStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useSchuelerLernplattformenStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useLehrerEinwilligungenStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useLehrerLernplattformenStore, import.meta.hot))
}
