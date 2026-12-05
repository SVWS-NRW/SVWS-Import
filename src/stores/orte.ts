import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ortSchluessel, type OrtImportRow, type OrtDetails } from '@/models/Orte'
import { fetchOrteDetails, createOrt } from '@/services/svwsService'

export const useOrteStore = defineStore('orte', () => {
  const rows = ref<OrtImportRow[]>([])
  const existingOrte = ref<OrtDetails[]>([])
  const uploading = ref(false)
  const uploadProgress = ref(0)
  const uploadTotal = ref(0)
  const uploadCancelled = ref(false)
  const loadingExisting = ref(false)

  const totalCount = computed(() => rows.value.length)
  const validCount = computed(() => rows.value.filter(r => r._valid && !r._sent).length)
  const sentCount = computed(() => rows.value.filter(r => r._sent).length)
  const errorCount = computed(() => rows.value.filter(r => !r._valid && !r._vorhanden).length)
  const vorhandenCount = computed(() => rows.value.filter(r => r._vorhanden && !r._sent).length)

  const existingKeys = computed(() => {
    const keys = new Set<string>()
    for (const o of existingOrte.value) {
      if (o.plz && o.ortsname) keys.add(ortSchluessel(o.plz, o.ortsname))
    }
    return keys
  })

  function setRows(newRows: OrtImportRow[]): void {
    rows.value = newRows
  }

  function updateRow(id: string, patch: Partial<OrtImportRow>): void {
    const idx = rows.value.findIndex(r => r._id === id)
    if (idx !== -1) {
      rows.value[idx] = { ...rows.value[idx], ...patch, _serverError: undefined }
      validateAll()
    }
  }

  function deleteRow(id: string): void {
    rows.value = rows.value.filter(r => r._id !== id)
    validateAll()
  }

  function pruefeZeile(row: OrtImportRow, doppelt: boolean): OrtImportRow {
    if (row._sent) return row
    const errors: string[] = []
    const plz = row.plz.trim()
    const ort = row.ort.trim()
    if (!plz) errors.push('PLZ fehlt')
    else if (/\s/.test(plz)) errors.push('PLZ darf keine Leerzeichen enthalten')
    else if (plz.length > 10) errors.push('PLZ zu lang (max. 10 Zeichen)')
    if (!ort) errors.push('Ortsname fehlt')
    else if (ort.length > 50) errors.push('Ortsname zu lang (max. 50 Zeichen)')
    if (row.kreis.trim().length > 3) errors.push('Kreis zu lang (max. 3 Zeichen)')
    if (doppelt) errors.push('PLZ und Ort kommen in der Datei mehrfach vor')
    if (row._serverError) errors.push(row._serverError)

    const vorhanden = errors.length === 0 && existingKeys.value.has(ortSchluessel(plz, ort))
    if (vorhanden) errors.push('Ort ist bereits in der Datenbank vorhanden')
    return { ...row, _errors: errors, _valid: errors.length === 0, _vorhanden: vorhanden }
  }

  /** Prüft alle Zeilen; Doppelungen innerhalb der Datei werden ab dem zweiten Vorkommen gemeldet */
  function validateAll(): void {
    const gesehen = new Set<string>()
    rows.value = rows.value.map(row => {
      const schluessel = ortSchluessel(row.plz, row.ort)
      const doppelt = row.plz.trim() !== '' && row.ort.trim() !== '' && gesehen.has(schluessel)
      gesehen.add(schluessel)
      return pruefeZeile(row, doppelt)
    })
  }

  /** Entfernt Zeilen, deren Ort schon in der Datenbank steht */
  function removeVorhandene(): void {
    rows.value = rows.value.filter(r => !r._vorhanden || r._sent)
  }

  function clear(): void {
    rows.value = []
  }

  async function loadExisting(): Promise<{ error?: string }> {
    loadingExisting.value = true
    try {
      existingOrte.value = await fetchOrteDetails()
      validateAll()
      return {}
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Fehler beim Laden der Orte' }
    } finally {
      loadingExisting.value = false
    }
  }

  async function uploadAll(selectedIds?: Set<string>): Promise<{ sent: number; failed: number }> {
    uploading.value = true
    let sent = 0
    let failed = 0
    const useSelection = selectedIds !== undefined && selectedIds.size > 0
    const updated = [...rows.value]
    uploadTotal.value = updated.filter(r => r._valid && !r._sent && (!useSelection || selectedIds!.has(r._id))).length
    uploadProgress.value = 0
    uploadCancelled.value = false

    for (let i = 0; i < updated.length; i++) {
      if (uploadCancelled.value) break
      const row = updated[i]
      if (!row._valid || row._sent) continue
      if (useSelection && !selectedIds!.has(row._id)) continue
      const result = await createOrt(row)
      if (result.success) {
        updated[i] = { ...row, _sent: true, _errors: [] }
        sent++
      } else {
        const meldung = result.error ?? 'Unbekannter Fehler'
        updated[i] = { ...row, _valid: false, _errors: [meldung], _serverError: meldung }
        failed++
      }
      uploadProgress.value++
    }
    rows.value = updated
    uploading.value = false
    return { sent, failed }
  }

  function stopUpload(): void {
    uploadCancelled.value = true
  }

  return {
    rows,
    existingOrte,
    uploading,
    uploadProgress,
    uploadTotal,
    loadingExisting,
    totalCount,
    validCount,
    sentCount,
    errorCount,
    vorhandenCount,
    setRows,
    updateRow,
    deleteRow,
    validateAll,
    removeVorhandene,
    clear,
    loadExisting,
    uploadAll,
    stopUpload,
  }
})
