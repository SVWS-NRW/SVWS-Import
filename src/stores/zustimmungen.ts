/**
 * Import von „Abgefragt“ und „Zugestimmt“ zu Einwilligungen und Lernplattformen. Beide Importe
 * unterscheiden sich nur im Katalog und im Endpunkt und teilen sich deshalb die Store-Logik.
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchSchuelerAktuell,
  fetchSchuelerEinwilligungsarten,
  fetchLernplattformKatalog,
  patchSchuelerEinwilligung,
  patchSchuelerLernplattform,
  type UploadResult,
} from '@/services/svwsService'
import { parseJaNein } from '@/models/SchuelerLernabschnitt'
import type { SchuelerZustimmungImportRow, Zustimmung } from '@/models/SchuelerZustimmung'
import { normalisiereDatum } from '@/utils/csvParser'
import {
  buildSchuelerVerzeichnis,
  buildKatalogVerzeichnis,
  pruefeSchueler,
  resolveKatalogEintrag,
  type KatalogEintrag,
  type KatalogVerzeichnis,
  type SchuelerVerzeichnis,
} from '@/utils/schuelerAbgleich'

interface ZustimmungQuelle {
  /** Bezeichnung des Katalogeintrags in Meldungen */
  eintragLabel: string
  ladeKatalog: () => Promise<KatalogEintrag[]>
  sende: (idSchueler: number, idEintrag: number, zustimmung: Zustimmung) => Promise<UploadResult>
}

export interface ZustimmungUploadErgebnis {
  updated: number
  failed: number
}

function defineZustimmungStore<Id extends string>(storeId: Id, quelle: ZustimmungQuelle) {
  return defineStore(storeId, () => {
    const rows = ref<SchuelerZustimmungImportRow[]>([])
    const uploading = ref(false)
    const uploadProgress = ref(0)
    const uploadTotal = ref(0)
    const uploadCancelled = ref(false)

    const schueler = ref<SchuelerVerzeichnis | null>(null)
    const katalog = ref<KatalogVerzeichnis | null>(null)
    const lookupLoaded = ref(false)
    const lookupLoading = ref(false)

    const totalCount = computed(() => rows.value.length)
    const validCount = computed(() => rows.value.filter(r => r._valid && !r._sent).length)
    const errorCount = computed(() => rows.value.filter(r => !r._valid && !r._sent).length)
    const sentCount  = computed(() => rows.value.filter(r => r._sent).length)

    async function loadLookup(force = false): Promise<{ error?: string }> {
      if (lookupLoaded.value && !force) return {}
      lookupLoading.value = true
      try {
        const [schuelerList, eintraege] = await Promise.all([fetchSchuelerAktuell(true), quelle.ladeKatalog()])
        schueler.value = buildSchuelerVerzeichnis(schuelerList)
        katalog.value = buildKatalogVerzeichnis(eintraege)
        lookupLoaded.value = true
        return {}
      } catch (e) {
        return { error: e instanceof Error ? e.message : 'Fehler beim Laden der Daten' }
      } finally {
        lookupLoading.value = false
      }
    }

    function resolveAndValidate(): void {
      const gesehen = new Set<string>()
      for (const row of rows.value) {
        if (row._sent) continue
        const fehler = pruefeSchueler(row, lookupLoaded.value ? schueler.value : null)
        const mitEintragId = !!row.eintragId.trim()
        if (!mitEintragId && !row.eintrag.trim()) fehler.push({ feld: 'eintrag', text: `${quelle.eintragLabel} fehlt` })

        row._idEintrag = null
        if (lookupLoaded.value && katalog.value && (mitEintragId || row.eintrag.trim())) {
          const treffer = resolveKatalogEintrag(katalog.value, row.eintragId, row.eintrag, quelle.eintragLabel, { id: 'eintragId', name: 'eintrag' })
          if ('id' in treffer) row._idEintrag = treffer.id
          else fehler.push(treffer)
        }

        for (const [feld, label] of [['abgefragt', 'Abgefragt'], ['zugestimmt', 'Zugestimmt']] as const) {
          if (row[feld].trim() && parseJaNein(row[feld]) === null) fehler.push({ feld, text: `${label}: „${row[feld]}" ist kein J/N-Wert` })
        }
        if (!row.abgefragt.trim() && !row.zugestimmt.trim()) fehler.push({ feld: 'abgefragt', text: 'Weder „Abgefragt“ noch „Zugestimmt“ angegeben' })

        if (row._schuelerId !== null && row._idEintrag !== null) {
          const key = `${row._schuelerId}|${row._idEintrag}`
          if (gesehen.has(key)) fehler.push({ feld: 'eintrag', text: `Doppelte Zeile für Schüler und ${quelle.eintragLabel}` })
          gesehen.add(key)
        }

        row._errors = fehler.map(f => f.text)
        row._fehlerFelder = [...new Set(fehler.map(f => f.feld))]
        row._valid = fehler.length === 0
      }
    }

    function setRows(newRows: SchuelerZustimmungImportRow[]): void {
      rows.value = newRows
      resolveAndValidate()
    }

    function updateRow(id: string, changes: Partial<SchuelerZustimmungImportRow>): void {
      const row = rows.value.find(r => r._id === id)
      if (!row) return
      Object.assign(row, changes)
      if ('geburtsdatum' in changes) row.geburtsdatum = normalisiereDatum(row.geburtsdatum.trim())
      resolveAndValidate()
    }

    function deleteRow(id: string): void {
      rows.value = rows.value.filter(r => r._id !== id)
      resolveAndValidate()
    }

    function clear(): void {
      rows.value = []
    }

    async function uploadAll(selectedIds?: Set<string>): Promise<ZustimmungUploadErgebnis> {
      const toSend = rows.value.filter(r =>
        r._valid && !r._sent && (selectedIds === undefined || selectedIds.has(r._id)),
      )
      uploading.value = true
      uploadProgress.value = 0
      uploadTotal.value = toSend.length
      uploadCancelled.value = false
      const ergebnis: ZustimmungUploadErgebnis = { updated: 0, failed: 0 }

      for (const row of toSend) {
        if (uploadCancelled.value) break
        uploadProgress.value++
        const result = row._schuelerId === null || row._idEintrag === null
          ? { success: false, error: `Schüler oder ${quelle.eintragLabel} nicht zugeordnet` }
          : await quelle.sende(row._schuelerId, row._idEintrag, {
              abgefragt:  parseJaNein(row.abgefragt) ?? undefined,
              zugestimmt: parseJaNein(row.zugestimmt) ?? undefined,
            })
        if (result.success) {
          row._errors = []
          row._sent = true
          ergebnis.updated++
        } else {
          row._errors = [result.error ?? 'Übertragung fehlgeschlagen']
          row._valid = false
          ergebnis.failed++
        }
      }

      uploading.value = false
      return ergebnis
    }

    function stopUpload(): void {
      uploadCancelled.value = true
    }

    return {
      rows,
      uploading,
      uploadProgress,
      uploadTotal,
      lookupLoading,
      lookupLoaded,
      totalCount,
      validCount,
      errorCount,
      sentCount,
      setRows,
      updateRow,
      deleteRow,
      clear,
      resolveAndValidate,
      loadLookup,
      uploadAll,
      stopUpload,
    }
  })
}

export const useEinwilligungenStore = defineZustimmungStore('einwilligungen', {
  eintragLabel: 'Einwilligungsart',
  ladeKatalog: async () =>
    (await fetchSchuelerEinwilligungsarten()).map(a => ({ id: a.id, namen: [a.bezeichnung, a.schluessel] })),
  sende: patchSchuelerEinwilligung,
})

export const useSchuelerLernplattformenStore = defineZustimmungStore('schuelerLernplattformen', {
  eintragLabel: 'Lernplattform',
  ladeKatalog: async () =>
    (await fetchLernplattformKatalog()).map(l => ({ id: l.id, namen: [l.bezeichnung] })),
  sende: patchSchuelerLernplattform,
})

export type ZustimmungStore = ReturnType<typeof useEinwilligungenStore> | ReturnType<typeof useSchuelerLernplattformenStore>

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useEinwilligungenStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useSchuelerLernplattformenStore, import.meta.hot))
}
