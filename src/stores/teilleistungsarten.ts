import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchTeilleistungsarten,
  createTeilleistungsart,
  patchTeilleistungsart,
  deleteTeilleistungsarten,
  type UploadResult,
} from '@/services/svwsService'
import {
  TEILLEISTUNGSART_MAX_LAENGE,
  TEILLEISTUNGSART_STANDARD_SORTIERUNG,
  type Teilleistungsart,
  type TeilleistungsartDaten,
  type TeilleistungsartImportRow,
} from '@/models/Teilleistungsart'
import { parseJaNein, parseGanzzahl } from '@/models/SchuelerLernabschnitt'

const norm = (v: string) => v.trim().toLowerCase()

export const useTeilleistungsartenStore = defineStore('teilleistungsarten', () => {
  const arten = ref<Teilleistungsart[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const rows = ref<TeilleistungsartImportRow[]>([])
  const uploading = ref(false)
  const uploadProgress = ref(0)
  const uploadTotal = ref(0)
  const uploadCancelled = ref(false)

  const totalCount = computed(() => rows.value.length)
  const validCount = computed(() => rows.value.filter(r => r._valid && !r._sent).length)
  const errorCount = computed(() => rows.value.filter(r => !r._valid && !r._vorhanden && !r._sent).length)
  const sentCount  = computed(() => rows.value.filter(r => r._sent).length)

  /** Wirft bei Fehlern, damit die Ansicht sie anzeigen kann */
  async function load(): Promise<void> {
    loading.value = true
    try {
      const geladen = await fetchTeilleistungsarten()
      arten.value = geladen.sort((a, b) => a.sortierung - b.sortierung || a.bezeichnung.localeCompare(b.bezeichnung, 'de', { numeric: true }))
      loaded.value = true
      validateAll()
    } finally {
      loading.value = false
    }
  }

  /** Prüft eine Bezeichnung; eigeneId schließt den bearbeiteten Eintrag aus dem Vergleich aus */
  function pruefeBezeichnung(bezeichnung: string, eigeneId?: number): string | null {
    const name = bezeichnung.trim()
    if (!name) return 'Bezeichnung fehlt'
    if (name.length > TEILLEISTUNGSART_MAX_LAENGE) return `Bezeichnung: höchstens ${TEILLEISTUNGSART_MAX_LAENGE} Zeichen`
    if (arten.value.some(a => a.id !== eigeneId && norm(a.bezeichnung) === norm(name))) return `„${name}“ ist bereits vorhanden`
    return null
  }

  async function create(daten: TeilleistungsartDaten): Promise<UploadResult> {
    const fehler = pruefeBezeichnung(daten.bezeichnung)
    if (fehler) return { success: false, error: fehler }
    const result = await createTeilleistungsart({ ...daten, bezeichnung: daten.bezeichnung.trim() })
    if (result.success) await load()
    return result
  }

  async function update(id: number, patch: Partial<TeilleistungsartDaten>): Promise<UploadResult> {
    if (patch.bezeichnung !== undefined) {
      const fehler = pruefeBezeichnung(patch.bezeichnung, id)
      if (fehler) return { success: false, error: fehler }
      patch = { ...patch, bezeichnung: patch.bezeichnung.trim() }
    }
    const result = await patchTeilleistungsart(id, patch)
    if (result.success) await load()
    return result
  }

  async function remove(ids: number[]): Promise<{ deleted: number; errors: string[] }> {
    const namen = new Map(arten.value.map(a => [a.id, a.bezeichnung]))
    const ergebnis = await deleteTeilleistungsarten(ids)
    await load()
    return {
      deleted: ergebnis.filter(e => e.success).length,
      errors: ergebnis.filter(e => !e.success).map(e => `${namen.get(e.id) ?? e.id}: ${e.log?.join(' ') || 'Löschen fehlgeschlagen'}`),
    }
  }

  // ── Import ────────────────────────────────────────────────────────────────

  function validateAll(): void {
    const gesehen = new Set<string>()
    for (const row of rows.value) {
      if (row._sent) continue
      const errors: string[] = []
      const name = row.bezeichnung.trim()
      row._vorhanden = !!name && arten.value.some(a => norm(a.bezeichnung) === norm(name))
      if (!row._vorhanden) {
        const fehler = pruefeBezeichnung(name)
        if (fehler) errors.push(fehler)
      }
      if (name && gesehen.has(norm(name))) errors.push('Bezeichnung kommt in der Datei mehrfach vor')
      gesehen.add(norm(name))
      if (row.sortierung.trim() && parseGanzzahl(row.sortierung) === null) errors.push(`Sortierung „${row.sortierung}“ ist keine ganze Zahl`)
      if (row.sichtbar.trim() && parseJaNein(row.sichtbar) === null) errors.push(`Sichtbar „${row.sichtbar}“ ist kein J/N-Wert`)
      row._errors = errors
      row._valid = errors.length === 0 && !row._vorhanden
    }
  }

  function setRows(newRows: TeilleistungsartImportRow[]): void {
    rows.value = newRows
    validateAll()
  }

  function updateRow(id: string, changes: Partial<TeilleistungsartImportRow>): void {
    const row = rows.value.find(r => r._id === id)
    if (!row) return
    Object.assign(row, changes)
    validateAll()
  }

  function clear(): void {
    rows.value = []
  }

  async function uploadAll(selectedIds?: Set<string>): Promise<{ sent: number; failed: number }> {
    const toSend = rows.value.filter(r => r._valid && !r._sent && (selectedIds === undefined || selectedIds.has(r._id)))
    uploading.value = true
    uploadProgress.value = 0
    uploadTotal.value = toSend.length
    uploadCancelled.value = false
    let sent = 0
    let failed = 0

    for (const row of toSend) {
      if (uploadCancelled.value) break
      uploadProgress.value++
      const result = await createTeilleistungsart({
        bezeichnung: row.bezeichnung.trim(),
        sortierung: parseGanzzahl(row.sortierung) ?? TEILLEISTUNGSART_STANDARD_SORTIERUNG,
        istSichtbar: parseJaNein(row.sichtbar) ?? true,
      })
      if (result.success) {
        row._errors = []
        row._sent = true
        sent++
      } else {
        row._errors = [result.error ?? 'Anlegen fehlgeschlagen']
        row._valid = false
        failed++
      }
    }

    uploading.value = false
    return { sent, failed }
  }

  function stopUpload(): void {
    uploadCancelled.value = true
  }

  return {
    arten, loading, loaded, rows, uploading, uploadProgress, uploadTotal,
    totalCount, validCount, errorCount, sentCount,
    load, create, update, remove, setRows, updateRow, clear, uploadAll, stopUpload,
  }
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useTeilleistungsartenStore, import.meta.hot))
}
