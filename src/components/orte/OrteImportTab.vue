<template>
  <div class="tab-view">
    <div class="table-header">
      <ImportStats
        :total="store.totalCount"
        :valid="store.validCount"
        :errors="store.errorCount"
        :sent="store.sentCount"
      />
      <span v-if="store.vorhandenCount > 0" class="vorhanden-hinweis">
        {{ store.vorhandenCount }} bereits vorhanden
      </span>
      <div class="header-actions">
        <FileUpload
          :key="fileKey"
          mode="basic"
          :auto="false"
          :multiple="false"
          accept=".csv,.dat,.txt"
          chooseLabel="Datei laden"
          chooseIcon="pi pi-folder-open"
          :maxFileSize="50000000"
          :disabled="parsing"
          @select="onFileSelect"
        />
        <Button
          :label="store.uploading ? `${store.uploadProgress} / ${store.uploadTotal}` : selectedCount > 0 ? `${selectedCount} senden` : 'Alles senden'"
          icon="pi pi-upload"
          size="small"
          :disabled="store.validCount === 0 || store.uploading"
          :loading="store.uploading"
          @click="handleUploadAll"
        />
        <Button
          v-if="store.vorhandenCount > 0 && !store.uploading"
          v-tooltip.top="'Zeilen entfernen, deren Ort schon in der Datenbank steht'"
          label="Vorhandene entfernen"
          icon="pi pi-filter-slash"
          severity="secondary"
          text
          size="small"
          @click="store.removeVorhandene()"
        />
        <Button
          :label="store.uploading ? 'Stoppen' : 'Leeren'"
          :icon="store.uploading ? 'pi pi-stop' : 'pi pi-trash'"
          :severity="store.uploading ? 'warn' : 'danger'"
          text
          size="small"
          @click="store.uploading ? store.stopUpload() : confirmClear()"
        />
        <Button
          v-tooltip.top="'Orte aus Datenbank laden'"
          icon="pi pi-refresh"
          severity="secondary"
          size="small"
          text
          :loading="store.loadingExisting"
          @click="handleLoadExisting"
        />
      </div>
    </div>

    <Message v-if="parseError" severity="error" :closable="true" @close="parseError = ''">
      {{ parseError }}
    </Message>

    <Message v-if="geonamesInfo" severity="success" :closable="true" @close="geonamesInfo = ''">
      {{ geonamesInfo }}
    </Message>

    <Message v-if="uploadResult" :severity="uploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="uploadResult = null">
      {{ uploadResult.sent }} Orte angelegt
      <span v-if="uploadResult.failed > 0">, {{ uploadResult.failed }} fehlgeschlagen</span>
    </Message>

    <Message v-if="loadError" severity="error" :closable="true" @close="loadError = ''">
      {{ loadError }}
    </Message>

    <Message severity="info" :closable="false">
      Erwartet wird eine CSV-Datei mit den Spalten <strong>plz</strong> und <strong>ort</strong>, optional
      <strong>kreis</strong> (Kfz-Kennzeichen, höchstens 3 Zeichen). Alternativ kann die Postleitzahlendatei
      <strong>DE.txt</strong> von GeoNames direkt geladen werden; daraus werden nur die Orte in
      Nordrhein-Westfalen übernommen, der Kreis wird als Kfz-Kennzeichen gesetzt. Orte, die mit gleicher PLZ und gleichem Namen schon in der
      Datenbank stehen, werden nicht gesendet.
    </Message>

    <div class="section">
      <h3 class="section-title">Vorhandene Orte ({{ store.existingOrte.length }})</h3>
      <ag-grid-vue
        :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'existing-table']"
        :rowData="store.existingOrte"
        :columnDefs="existingColDefs"
        :defaultColDef="readOnlyColDef"
        :animateRows="true"
      />
    </div>

    <div class="section">
      <h3 class="section-title">Zu importierende Orte</h3>
      <ag-grid-vue
        :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-table']"
        :rowData="store.rows"
        :columnDefs="importColDefs"
        :defaultColDef="defaultColDef"
        :rowClassRules="rowClassRules"
        :getRowId="getRowId"
        rowSelection="multiple"
        :suppressRowClickSelection="true"
        @cell-value-changed="onCellChanged"
        @grid-ready="onGridReady"
        @selection-changed="onSelectionChanged"
        :animateRows="true"
        :stopEditingWhenCellsLoseFocus="true"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { AgGridVue } from '@ag-grid-community/vue3'
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model'
import { ModuleRegistry, type ColDef, type GetRowIdParams, type CellValueChangedEvent, type GridApi, type GridReadyEvent } from '@ag-grid-community/core'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import Message from 'primevue/message'
import { useConfirm } from 'primevue/useconfirm'
import { useOrteStore } from '@/stores/orte'
import type { OrtImportRow } from '@/models/Orte'
import ImportStats from '@/components/ImportStats.vue'
import { useDarkMode } from '@/composables/useDarkMode'
import { parseOrteDatei } from '@/utils/csvParser'

ModuleRegistry.registerModules([ClientSideRowModelModule])

const store = useOrteStore()
const confirm = useConfirm()
const { isDark } = useDarkMode()
const uploadResult = ref<{ sent: number; failed: number } | null>(null)
const loadError = ref('')
const parseError = ref('')
const geonamesInfo = ref('')
const parsing = ref(false)
const fileKey = ref(0)
const gridApi = ref<GridApi | null>(null)
const selectedCount = ref(0)

function onGridReady(params: GridReadyEvent): void {
  gridApi.value = params.api
}

function onSelectionChanged(): void {
  selectedCount.value = gridApi.value?.getSelectedRows().length ?? 0
}

async function onFileSelect(event: { files: File[] }): Promise<void> {
  const file = event.files[0]
  if (!file) return
  parsing.value = true
  parseError.value = ''
  geonamesInfo.value = ''
  try {
    const ergebnis = await parseOrteDatei(file)
    if (ergebnis.geonames) {
      if (ergebnis.rows.length === 0) throw new Error('Die GeoNames-Datei enthält keine Orte in Nordrhein-Westfalen')
      const g = ergebnis.geonames
      geonamesInfo.value = `GeoNames-Datei erkannt: ${g.zeilenNrw} Orte in Nordrhein-Westfalen übernommen (von ${g.zeilenGesamt} Zeilen). ${g.grosskunden} Großkunden-Postleitzahlen (Ämter, Firmen u. ä.) wurden übersprungen.`
    } else if (ergebnis.rows.length === 0) {
      throw new Error('Keine Datensätze gefunden')
    }
    store.setRows(ergebnis.rows)
    store.validateAll()
  } catch (e) {
    parseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    parsing.value = false
  }
}

onMounted(async () => {
  await handleLoadExisting()
})

const readOnlyColDef: ColDef = {
  editable: false,
  sortable: true,
  filter: true,
  resizable: true,
}

const defaultColDef: ColDef = {
  editable: (params) => !params.data._sent,
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 80,
}

const existingColDefs: ColDef[] = [
  { field: 'id',       headerName: 'ID',    width: 90 },
  { field: 'plz',      headerName: 'PLZ',   width: 110 },
  { field: 'ortsname', headerName: 'Ort',   flex: 1 },
  { field: 'kreis',    headerName: 'Kreis', width: 100 },
]

function fehlerStil(row: OrtImportRow | undefined, stichwort: string) {
  return row && !row._sent && row._errors.some(e => e.includes(stichwort))
    ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' }
    : null
}

const importColDefs: ColDef<OrtImportRow>[] = [
  {
    field: 'plz',
    headerName: 'PLZ',
    width: 130,
    checkboxSelection: true,
    headerCheckboxSelection: true,
    cellStyle: (p) => fehlerStil(p.data, 'PLZ'),
  },
  { field: 'ort',   headerName: 'Ort',   flex: 1, cellStyle: (p) => fehlerStil(p.data, 'Ortsname') },
  { field: 'kreis', headerName: 'Kreis', width: 100, cellStyle: (p) => fehlerStil(p.data, 'Kreis') },
  {
    headerName: 'Status',
    width: 140,
    editable: false,
    cellRenderer: (params: { data: OrtImportRow }) => {
      const titel = params.data._errors.join('; ').replace(/"/g, '&quot;')
      if (params.data._sent) return '<span style="color:#22c55e">✔ Gesendet</span>'
      if (params.data._vorhanden) return `<span style="color:#64748b" title="${titel}">● Vorhanden</span>`
      if (!params.data._valid) return `<span style="color:#ef4444" title="${titel}">✖ Fehler</span>`
      return '<span style="color:#f59e0b">● Bereit</span>'
    },
  },
  {
    headerName: '',
    width: 60,
    editable: false,
    sortable: false,
    filter: false,
    cellRenderer: (params: { data: OrtImportRow }) =>
      params.data._sent
        ? ''
        : `<button onclick="window.__deleteOrt('${params.data._id}')" style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>`,
  },
]

const rowClassRules = {
  'row-sent':  (params: { data: OrtImportRow }) => params.data._sent,
  'row-error': (params: { data: OrtImportRow }) => !params.data._valid && !params.data._sent && !params.data._vorhanden,
}

function getRowId(params: GetRowIdParams<OrtImportRow>): string {
  return params.data._id
}

function onCellChanged(event: CellValueChangedEvent<OrtImportRow>): void {
  if (event.data) {
    store.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue ?? '' })
  }
}

;(window as unknown as Record<string, unknown>).__deleteOrt = (id: string) => {
  store.deleteRow(id)
}

async function handleLoadExisting(): Promise<void> {
  loadError.value = ''
  const result = await store.loadExisting()
  if (result.error) loadError.value = result.error
}

async function handleUploadAll(): Promise<void> {
  uploadResult.value = null
  const selected = gridApi.value?.getSelectedRows() ?? []
  const selectedIds = selected.length > 0 ? new Set(selected.map((r: { _id: string }) => r._id)) : undefined
  uploadResult.value = await store.uploadAll(selectedIds)
  if ((uploadResult.value?.sent ?? 0) > 0) {
    await handleLoadExisting()
  }
}

function confirmClear(): void {
  confirm.require({
    message: 'Alle zu importierenden Orte verwerfen?',
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, leeren',
    rejectLabel: 'Abbrechen',
    accept: () => { store.clear(); fileKey.value++; geonamesInfo.value = '' },
  })
}
</script>

<style>
.row-sent  { opacity: 0.6; }
.row-error { background-color: #fff5f5 !important; }
.dark .row-error { background-color: #3b0c0c !important; }
</style>

<style scoped>
.tab-view {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding-top: 0.75rem;
}

.table-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.vorhanden-hinweis {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.section-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
}

.existing-table {
  height: 220px;
}

.data-table {
  height: 420px;
}

:deep(.header-actions .p-button),
:deep(.p-fileupload-basic .p-button) {
  padding: 0.35rem 0.75rem;
  font-size: 0.9rem;
}

:deep(.header-actions .p-button .p-button-icon),
:deep(.p-fileupload-basic .p-button .p-button-icon) {
  font-size: 0.9rem;
}

:deep(.p-fileupload-label),
:deep(.p-fileupload-basic-content > span:not([class*="p-button"])) {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}
</style>
