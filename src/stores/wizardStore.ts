import { defineStore } from 'pinia'
import { ref, shallowRef, computed } from 'vue'
import type { ImportModule, MappedRow, ImportContext } from '@/models/ImportSchema'
import type { ColumnMapping } from '@/models/ColumnMapping'
import type { RawImportData } from '@/models/RawImportData'

export type WizardStep = 'upload' | 'preview' | 'mapping' | 'edit' | 'send'

const STEP_ORDER: WizardStep[] = ['upload', 'preview', 'mapping', 'edit', 'send']

export const useWizardStore = defineStore('wizard', () => {
  const currentStep    = ref<WizardStep>('upload')
  const selectedModule = ref<ImportModule | null>(null)
  // shallowRef: Vue DevTools serialisiert nur die Referenz, nicht 10.000+ Zeilen tief
  const rawData        = shallowRef<RawImportData | null>(null)
  const columnMapping  = ref<ColumnMapping | null>(null)
  const mappedRows     = shallowRef<MappedRow[]>([])
  const context        = ref<ImportContext>({})
  const uploading      = ref(false)
  const completedSteps = ref<Set<WizardStep>>(new Set())

  // ── Computed ───────────────────────────────────────────────────────────────

  const currentStepIndex = computed(() => STEP_ORDER.indexOf(currentStep.value))

  /** Sind alle Pflichtfelder des Moduls in der aktuellen Mapping-Konfiguration zugewiesen? */
  const hasRequiredFieldsMapped = computed((): boolean => {
    if (!selectedModule.value || !columnMapping.value) return false
    const assignedKeys = new Set(
      columnMapping.value.assignments
        .filter(a => a.targetFieldKey !== null)
        .map(a => a.targetFieldKey as string),
    )
    return selectedModule.value.fields
      .filter(f => f.required)
      .every(f => assignedKeys.has(f.key))
  })

  /** Darf der aktuelle Schritt vorwärts navigiert werden? */
  const canAdvance = computed((): boolean => {
    switch (currentStep.value) {
      case 'upload':  return rawData.value !== null && selectedModule.value !== null
      case 'preview': return rawData.value !== null
      case 'mapping': return columnMapping.value !== null && hasRequiredFieldsMapped.value
      case 'edit':    return mappedRows.value.length > 0
      default:        return false
    }
  })

  const totalCount = computed(() => mappedRows.value.length)
  const errorCount = computed(() => mappedRows.value.filter(r => !r._valid).length)
  const sentCount  = computed(() => mappedRows.value.filter(r => r._sent).length)
  const readyCount = computed(() => mappedRows.value.filter(r => r._valid && !r._sent).length)

  // ── Navigation ─────────────────────────────────────────────────────────────

  function advanceStep(): void {
    const idx = currentStepIndex.value
    if (idx < STEP_ORDER.length - 1 && canAdvance.value) {
      completedSteps.value.add(currentStep.value)
      currentStep.value = STEP_ORDER[idx + 1]
    }
  }

  function goToStep(step: WizardStep): void {
    const targetIdx  = STEP_ORDER.indexOf(step)
    const currentIdx = currentStepIndex.value
    // Rückwärts immer erlaubt; vorwärts nur zu bereits abgeschlossenen Schritten
    if (targetIdx <= currentIdx || completedSteps.value.has(step)) {
      currentStep.value = step
    }
  }

  // ── Setter ─────────────────────────────────────────────────────────────────

  function setModule(module: ImportModule): void {
    selectedModule.value = module
    // Mapping zurücksetzen, wenn das Modul wechselt
    columnMapping.value = null
    mappedRows.value = []
    completedSteps.value = new Set()
  }

  function setRawData(data: RawImportData): void {
    // Eine Zuordnung verweist auf Spaltennamen: Sie gilt nur weiter, wenn die neue Datei dieselben Spalten hat.
    // Sonst blieben die Felder in „Prüfen“ leer, obwohl Schritt 3 sie als zugeordnet anzeigt.
    const spalten = (d: RawImportData | null) => JSON.stringify(d?.columns.map(c => c.name))
    if (spalten(data) !== spalten(rawData.value)) columnMapping.value = null
    // Zeilen und erledigte Schritte gehören zur bisherigen Datei
    mappedRows.value = []
    completedSteps.value = new Set()
    rawData.value = data
  }

  function setColumnMapping(mapping: ColumnMapping): void {
    columnMapping.value = mapping
  }

  function setMappedRows(rows: MappedRow[]): void {
    mappedRows.value = rows
  }

  function setContext(ctx: ImportContext): void {
    context.value = { ...context.value, ...ctx }
  }

  // ── Zeilenbearbeitung ──────────────────────────────────────────────────────

  function updateRow(id: string, patch: Partial<MappedRow>): void {
    const idx = mappedRows.value.findIndex(r => r._id === id)
    if (idx !== -1) {
      const updated = [...mappedRows.value]
      updated[idx] = { ...updated[idx], ...patch }
      mappedRows.value = updated
    }
  }

  function deleteRow(id: string): void {
    mappedRows.value = mappedRows.value.filter(r => r._id !== id)
  }

  /** angelegt: Der Datensatz ist trotz Fehler auf dem Server und darf nicht erneut gesendet werden */
  function markSent(id: string, serverError?: string, angelegt = false): void {
    const idx = mappedRows.value.findIndex(r => r._id === id)
    if (idx !== -1) {
      const updated = [...mappedRows.value]
      updated[idx] = {
        ...updated[idx],
        _sent: !serverError || angelegt,
        _serverError: serverError,
        _errors: serverError ? [serverError] : [],
      }
      mappedRows.value = updated
    }
  }

  // ── Reset ──────────────────────────────────────────────────────────────────

  function reset(): void {
    currentStep.value    = 'upload'
    selectedModule.value = null
    rawData.value        = null
    columnMapping.value  = null
    mappedRows.value     = []
    context.value        = {}
    uploading.value      = false
    completedSteps.value = new Set()
  }

  return {
    // State
    currentStep, selectedModule, rawData, columnMapping,
    mappedRows, context, uploading, completedSteps,
    // Computed
    currentStepIndex, hasRequiredFieldsMapped, canAdvance,
    totalCount, errorCount, sentCount, readyCount,
    // Navigation
    advanceStep, goToStep,
    // Setter
    setModule, setRawData, setColumnMapping, setMappedRows, setContext,
    // Zeilenbearbeitung
    updateRow, deleteRow, markSent,
    // Reset
    reset,
  }
})
