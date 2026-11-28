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
  type SchuelerListeEintrag,
  type UploadResult,
} from '@/services/svwsService'
import { parseJaNein } from '@/models/SchuelerLernabschnitt'
import type { SchuelerZustimmungImportRow, Zustimmung } from '@/models/SchuelerZustimmung'
import { normalisiereDatum } from '@/utils/csvParser'

interface KatalogEintrag {
  id: number
  /** Bezeichnungen, unter denen der Eintrag in der Datei stehen darf */
  namen: (string | null | undefined)[]
}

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

const norm = (v: string | null | undefined) => (v ?? '').trim().toLowerCase()

function lookupKey(nachname: string, vorname: string, geburtsdatum: string): string {
  return `${norm(nachname)}||${norm(vorname)}||${geburtsdatum.trim()}`
}

function defineZustimmungStore<Id extends string>(storeId: Id, quelle: ZustimmungQuelle) {
  return defineStore(storeId, () => {
    const rows = ref<SchuelerZustimmungImportRow[]>([])
    const uploading = ref(false)
    const uploadProgress = ref(0)
    const uploadTotal = ref(0)
    const uploadCancelled = ref(false)

    const schuelerMap = ref<Map<string, number[]>>(new Map())
    const schuelerById = ref<Map<number, SchuelerListeEintrag>>(new Map())
    /** Name (lowercase) → IDs; mehrere IDs = Name nicht eindeutig */
    const katalogMap = ref<Map<string, number[]>>(new Map())
    const katalogIds = ref<Map<number, string[]>>(new Map())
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
        const [schuelerList, katalog] = await Promise.all([fetchSchuelerAktuell(true), quelle.ladeKatalog()])

        const sMap = new Map<string, number[]>()
        const byId = new Map<number, SchuelerListeEintrag>()
        for (const s of schuelerList) {
          byId.set(s.id, s)
          const key = lookupKey(s.nachname, s.vorname, s.geburtsdatum ? normalisiereDatum(s.geburtsdatum) : '')
          sMap.set(key, [...(sMap.get(key) ?? []), s.id])
        }
        schuelerMap.value = sMap
        schuelerById.value = byId

        const kMap = new Map<string, number[]>()
        for (const eintrag of katalog) {
          for (const name of new Set(eintrag.namen.map(norm).filter(Boolean))) {
            kMap.set(name, [...(kMap.get(name) ?? []), eintrag.id])
          }
        }
        katalogMap.value = kMap
        katalogIds.value = new Map(katalog.map(e => [e.id, e.namen.map(norm).filter(Boolean)]))
        lookupLoaded.value = true
        return {}
      } catch (e) {
        return { error: e instanceof Error ? e.message : 'Fehler beim Laden der Daten' }
      } finally {
        lookupLoading.value = false
      }
    }

    /**
     * Zuordnung über die Schüler-ID, falls angegeben. Angegebene Namen/Geburtsdatum müssen zum
     * Schüler mit dieser ID passen, damit ein Tippfehler in der ID nicht unbemerkt bleibt.
     */
    function resolveSchueler(row: SchuelerZustimmungImportRow): void {
      const raw = row.schuelerId.trim()
      if (raw) {
        const s = /^\d+$/.test(raw) ? schuelerById.value.get(Number(raw)) : undefined
        if (!s) { row._lookupStatus = 'not_found'; row._schuelerId = null; return }
        const passt =
          (!row.nachname.trim()     || norm(row.nachname) === norm(s.nachname)) &&
          (!row.vorname.trim()      || norm(row.vorname)  === norm(s.vorname)) &&
          (!row.geburtsdatum.trim() || !s.geburtsdatum    || row.geburtsdatum.trim() === normalisiereDatum(s.geburtsdatum))
        row._lookupStatus = passt ? 'ok' : 'mismatch'
        row._schuelerId   = passt ? s.id : null
        return
      }
      const ids = schuelerMap.value.get(lookupKey(row.nachname, row.vorname, row.geburtsdatum))
      if (!ids || ids.length === 0) { row._lookupStatus = 'not_found'; row._schuelerId = null }
      else if (ids.length > 1)      { row._lookupStatus = 'ambiguous'; row._schuelerId = null }
      else                          { row._lookupStatus = 'ok';        row._schuelerId = ids[0] }
    }

    /**
     * Zuordnung über die ID, falls angegeben, sonst über den Namen. Ein zusätzlich angegebener Name
     * muss zur ID passen, damit ein Tippfehler in der ID nicht unbemerkt bleibt.
     */
    function resolveEintrag(row: SchuelerZustimmungImportRow): { id: number } | { feld: string; text: string } {
      const rawId = row.eintragId.trim()
      const name = row.eintrag.trim()
      if (rawId) {
        const id = Number(rawId)
        const namen = /^\d+$/.test(rawId) ? katalogIds.value.get(id) : undefined
        if (!namen) return { feld: 'eintragId', text: `${quelle.eintragLabel} mit der ID „${rawId}" ist nicht im Katalog der Schule` }
        if (name && !namen.includes(norm(name))) return { feld: 'eintragId', text: `${quelle.eintragLabel}: ID ${rawId} passt nicht zu „${name}"` }
        return { id }
      }
      const ids = katalogMap.value.get(norm(name)) ?? []
      if (ids.length === 1) return { id: ids[0] }
      return { feld: 'eintrag', text: `${quelle.eintragLabel} „${name}" ${ids.length ? 'ist im Katalog nicht eindeutig – bitte die ID angeben' : 'ist nicht im Katalog der Schule'}` }
    }

    function resolveAndValidate(): void {
      const gesehen = new Set<string>()
      for (const row of rows.value) {
        if (row._sent) continue
        const fehler: { feld: string; text: string }[] = []
        const mitId = !!row.schuelerId.trim()
        // Mit Schüler-ID sind Name und Geburtsdatum optional (dienen nur der Gegenprüfung)
        if (!mitId) {
          if (!row.nachname.trim())     fehler.push({ feld: 'nachname', text: 'Nachname des Schülers fehlt' })
          if (!row.vorname.trim())      fehler.push({ feld: 'vorname', text: 'Vorname des Schülers fehlt' })
          if (!row.geburtsdatum.trim()) fehler.push({ feld: 'geburtsdatum', text: 'Geburtsdatum des Schülers fehlt' })
        }
        const mitEintragId = !!row.eintragId.trim()
        if (!mitEintragId && !row.eintrag.trim()) fehler.push({ feld: 'eintrag', text: `${quelle.eintragLabel} fehlt` })

        row._idEintrag = null
        if (lookupLoaded.value) {
          resolveSchueler(row)
          if (row._lookupStatus === 'not_found') fehler.push({ feld: 'schuelerId', text: mitId ? `Schüler-ID ${row.schuelerId.trim()} nicht gefunden` : 'Schüler nicht gefunden' })
          if (row._lookupStatus === 'mismatch')  fehler.push({ feld: 'schuelerId', text: `Schüler-ID ${row.schuelerId.trim()} passt nicht zu Name/Geburtsdatum` })
          if (row._lookupStatus === 'ambiguous') fehler.push({ feld: 'nachname', text: 'Schüler nicht eindeutig (mehrere Treffer)' })
          if (mitEintragId || row.eintrag.trim()) {
            const treffer = resolveEintrag(row)
            if ('id' in treffer) row._idEintrag = treffer.id
            else fehler.push(treffer)
          }
        } else {
          fehler.push({ feld: 'nachname', text: 'Schüler noch nicht abgeglichen' })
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
