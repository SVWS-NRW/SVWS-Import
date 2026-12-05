<template>
  <div class="step-preview">

    <!-- ── Stats-Leiste ─────────────────────────────────────────────────── -->
    <div class="preview-bar">
      <div class="stats">
        <span class="stat neutral">
          <i class="pi pi-table" />
          {{ wizardStore.totalCount }} Zeilen
        </span>
        <span class="stat-sep">·</span>
        <span class="stat" :class="wizardStore.errorCount > 0 ? 'error' : 'neutral'">
          <i class="pi pi-times-circle" />
          {{ wizardStore.errorCount }} Fehler
        </span>
        <span class="stat-sep">·</span>
        <span class="stat ready">
          <i class="pi pi-check-circle" />
          {{ wizardStore.readyCount }} bereit
        </span>
      </div>

      <div class="bar-actions">
        <Button
          :label="showOnlyErrors ? 'Alle Zeilen' : 'Nur Fehler'"
          :icon="showOnlyErrors ? 'pi pi-list' : 'pi pi-times-circle'"
          :severity="showOnlyErrors ? 'secondary' : 'danger'"
          size="small"
          outlined
          :disabled="wizardStore.errorCount === 0"
          @click="toggleErrorFilter"
        />
      </div>
    </div>

    <!-- ── Wohnorte gegen den Ortskatalog ───────────────────────────────── -->
    <FehlendeOrteHinweis
      v-if="ortPruefung"
      :pruefung="ortPruefung"
      v-bind="ortTexte"
    />

    <!-- ── Datentabelle ─────────────────────────────────────────────────── -->
    <ag-grid-vue
      :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-grid']"
      :rowData="wizardStore.mappedRows"
      :columnDefs="columnDefs"
      :defaultColDef="defaultColDef"
      :rowClassRules="rowClassRules"
      :getRowId="getRowId"
      :isExternalFilterPresent="isExternalFilterPresent"
      :doesExternalFilterPass="doesExternalFilterPass"
      :enableBrowserTooltips="true"
      :animateRows="true"
      :stopEditingWhenCellsLoseFocus="true"
      @cell-value-changed="onCellChanged"
      @grid-ready="onGridReady"
    />

  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted, nextTick } from 'vue'
import { AgGridVue } from '@ag-grid-community/vue3'
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model'
import {
  ModuleRegistry,
  type ColDef,
  type GetRowIdParams,
  type CellValueChangedEvent,
  type GridReadyEvent,
  type GridApi,
  type IRowNode,
} from '@ag-grid-community/core'
import Button from 'primevue/button'
import { useWizardStore } from '@/stores/wizardStore'
import { useDarkMode } from '@/composables/useDarkMode'
import type { ImportModule, MappedRow, FieldDefinition } from '@/models/ImportSchema'
import FehlendeOrteHinweis from '@/components/orte/FehlendeOrteHinweis.vue'
import { useFehlendeOrte } from '@/composables/useFehlendeOrte'
import { orteAlsKatalogMap, type ZeileMitOrt } from '@/utils/fehlendeOrte'

ModuleRegistry.registerModules([ClientSideRowModelModule])

const props = defineProps<{ module: ImportModule }>()

const wizardStore = useWizardStore()
const { isDark }  = useDarkMode()
const gridApi     = ref<GridApi<MappedRow> | null>(null)
const showOnlyErrors = ref(false)

// ── Spaltendefinitionen ────────────────────────────────────────────────────

function fieldError(field: FieldDefinition, value: unknown, row?: Partial<MappedRow>): string | null {
  const v = String(value ?? '').trim()
  if (field.required && !v) return `${field.label}: Pflichtfeld fehlt`
  if (field.validate && v) return field.validate(v, wizardStore.context, row)
  return null
}

/** Fehler aller Felder einer Zeile, im selben Format wie beim Anwenden der Zuordnung */
function zeilenFehler(row: Partial<MappedRow>): string[] {
  const errors: string[] = []
  for (const field of props.module.fields) {
    const v = String(row[field.key] ?? '').trim()
    if (field.required && !v) {
      errors.push(`${field.label}: Pflichtfeld fehlt`)
    } else if (field.validate && v) {
      const err = field.validate(v, wizardStore.context, row)
      if (err) errors.push(`${field.label}: ${err}`)
    }
  }
  return errors
}

/** Ändert Werte einer Zeile und prüft sie neu */
function aktualisiereZeile(id: string, patch: Record<string, unknown>): void {
  const row = wizardStore.mappedRows.find(r => r._id === id)
  if (!row) return
  const errors = zeilenFehler({ ...row, ...patch })
  wizardStore.updateRow(id, { ...patch, _valid: errors.length === 0, _errors: errors })
}

/** Alle ungesendeten Zeilen neu prüfen, z. B. wenn sich ein Katalog geändert hat */
function pruefeAlleNeu(): void {
  wizardStore.setMappedRows(wizardStore.mappedRows.map(row => {
    if (row._sent) return row
    const errors = zeilenFehler(row)
    // Die Meldung eines fehlgeschlagenen Sendeversuchs bleibt sichtbar; erneut senden bleibt möglich
    return { ...row, _valid: errors.length === 0, _errors: row._serverError ? [...errors, row._serverError] : errors }
  }))
  nextTick(() => gridApi.value?.refreshCells({ force: true }))
}

// ── Wohnorte gegen den Ortskatalog ─────────────────────────────────────────

const ORTS_FELDER = ['plz', 'ort']
const hatOrtsfelder = ORTS_FELDER.every(key => props.module.fields.some(f => f.key === key))

function alsZeileMitOrt(row: Partial<MappedRow>): ZeileMitOrt {
  return { plz: String(row.plz ?? ''), ort: String(row.ort ?? ''), _sent: !!row._sent }
}

const ortPruefung = hatOrtsfelder
  ? useFehlendeOrte(
      computed(() => wizardStore.mappedRows.map(r => ({ ...alsZeileMitOrt(r), _id: r._id }))),
      (id, plz, ort) => aktualisiereZeile(id, { plz, ort }),
    )
  : null

// Bei Betrieben ist ein unbekannter Ort ein Fehler, bei Personen fehlt sonst nur der Wohnort
const ortTexte = props.module.entityType === 'betriebe'
  ? {
      folgeHinweis: 'Diese Zeilen können so nicht importiert werden.',
      dialogFolgeHinweis: 'Ohne Eintrag im Katalog kann die Zeile nicht importiert werden.',
      ignorierenLabel: 'Nicht ändern',
    }
  : {}

if (ortPruefung) {
  // Den hier geladenen Katalog auch zum Prüfen und Senden verwenden, damit beides denselben Stand hat
  watch(ortPruefung.katalog, (katalog) => {
    if (!katalog) return
    wizardStore.setContext({ kataloge: { ...wizardStore.context.kataloge, orte: orteAlsKatalogMap(katalog) } })
    pruefeAlleNeu()
  })
}

function colWidth(field: FieldDefinition): Partial<ColDef> {
  if (field.type === 'date')   return { width: 140 }
  if (field.type === 'enum')   return { width: 120 }
  if (field.type === 'number') return { width: 100 }
  return { flex: 1 }
}

const columnDefs: ColDef<MappedRow>[] = [
  ...props.module.fields.map((field): ColDef<MappedRow> => ({
    field: field.key,
    headerName: field.required ? `${field.label} *` : field.label,
    editable: true,
    minWidth: 90,
    ...colWidth(field),
    cellStyle: params => {
      const err = fieldError(field, params.value, params.data)
      if (err) return isDark.value ? { background: '#7f1d1d', color: '#fecaca' } : { background: '#fee2e2', color: '#991b1b' }
      // PLZ und Ort, die nicht im Ortskatalog stehen: Warnung
      if (ortPruefung && ORTS_FELDER.includes(field.key) && params.data && ortPruefung.ortFehlt(alsZeileMitOrt(params.data))) {
        return isDark.value ? { background: '#78350f', color: '' } : { background: '#fef3c7', color: '' }
      }
      // Leere Werte statt null, damit AG Grid die Markierung nach einer Korrektur wieder entfernt
      return { background: '', color: '' }
    },
    tooltipValueGetter: params => fieldError(field, params.value, params.data) ?? undefined,
  })),

  // Status-Spalte (rechts gepinnt)
  {
    headerName: 'Status',
    width: 110,
    editable: false,
    sortable: false,
    filter: false,
    pinned: 'right' as const,
    cellRenderer: (params: { data: MappedRow }) => {
      if (!params.data._valid) {
        const tip = (params.data._errors as string[]).join('; ').replace(/"/g, '&quot;')
        return `<span style="color:#ef4444" title="${tip}">✖ Fehler</span>`
      }
      return '<span style="color:#f59e0b">● Bereit</span>'
    },
  },

  // Löschen-Spalte (rechts gepinnt)
  {
    headerName: '',
    width: 48,
    editable: false,
    sortable: false,
    filter: false,
    pinned: 'right' as const,
    cellRenderer: (params: { data: MappedRow }) =>
      `<button onclick="window.__wizardDeleteRow('${params.data._id}')"
         style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem"
         title="Zeile löschen">✕</button>`,
  },
]

const defaultColDef: ColDef = {
  sortable: true,
  filter: true,
  resizable: true,
}

const rowClassRules = {
  'row-error': (params: { data: MappedRow }) => !params.data._valid,
}

function getRowId(params: GetRowIdParams<MappedRow>): string {
  return params.data._id
}

// ── Grid-Callbacks ─────────────────────────────────────────────────────────

function onGridReady(event: GridReadyEvent<MappedRow>) {
  gridApi.value = event.api
}

function isExternalFilterPresent(): boolean {
  return showOnlyErrors.value
}

function doesExternalFilterPass(node: IRowNode<MappedRow>): boolean {
  return node.data ? !node.data._valid : true
}

// Zellfarben werden nur beim Zeichnen bestimmt → beim Wechsel von Hell/Dunkel neu zeichnen
watch(isDark, () => {
  gridApi.value?.redrawRows()
}, { flush: 'post' })

watch(showOnlyErrors, () => {
  gridApi.value?.onFilterChanged()
})

function toggleErrorFilter() {
  showOnlyErrors.value = !showOnlyErrors.value
}

// ── Zell-Bearbeitung & Re-Validierung ──────────────────────────────────────

function onCellChanged(event: CellValueChangedEvent<MappedRow>): void {
  if (!event.data || !event.colDef.field) return

  aktualisiereZeile(event.data._id, { [event.colDef.field]: event.newValue })
  // Prüfungen über mehrere Felder: Auch die anderen Zellen der Zeile neu bewerten
  const api = event.api
  const id = event.data._id
  nextTick(() => {
    const node = api.getRowNode(id)
    if (node) api.refreshCells({ rowNodes: [node], force: true })
  })
}

// ── Zeile löschen via globalem Handler ────────────────────────────────────

;(window as unknown as Record<string, unknown>).__wizardDeleteRow = (id: string) => {
  wizardStore.deleteRow(id)
}

onUnmounted(() => {
  delete (window as unknown as Record<string, unknown>).__wizardDeleteRow
})
</script>

<style scoped>
.step-preview {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  flex: 1;
  min-height: 0;
}

/* ── Stats-Leiste ─────────────────────────────────────────────────────────── */

.preview-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-shrink: 0;
}

.stats {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
}

.stat {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-weight: 500;
}

.stat.neutral { color: var(--p-text-muted-color); }
.stat.error   { color: var(--p-red-500); }
.stat.ready   { color: var(--p-green-500); }

.stat-sep {
  color: var(--p-content-border-color);
  font-size: 1rem;
}

.bar-actions {
  flex-shrink: 0;
}

/* ── Datentabelle ─────────────────────────────────────────────────────────── */

.data-grid {
  flex: 1;
  min-height: 0;
}
</style>

<!-- Globale AG-Grid-Klassen müssen non-scoped sein -->
<style>
.ag-theme-quartz      .row-error { background-color: #fff5f5 !important; }
.ag-theme-quartz-dark .row-error { background-color: rgba(239,68,68,0.08) !important; }

.ag-theme-quartz-dark .cell-has-error {
  background-color: rgba(239, 68, 68, 0.2) !important;
  color: #fca5a5 !important;
}
</style>
