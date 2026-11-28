<template>
  <div class="tab-content">
    <div class="tab-actions">
      <ImportStats
        :total="store.totalCount"
        :valid="store.validCount"
        :errors="store.errorCount"
        :sent="store.sentCount"
      />
      <div class="action-buttons">
        <Button
          v-tooltip.top="'Schülerliste und Katalog neu aus Datenbank laden'"
          icon="pi pi-refresh"
          severity="secondary"
          size="small"
          text
          :loading="store.lookupLoading"
          :disabled="store.uploading"
          @click="handleReloadLookup"
        />
        <FileUpload
          :key="fileKey"
          mode="basic"
          :auto="false"
          :multiple="false"
          accept=".csv,.dat"
          chooseLabel="Datei laden"
          chooseIcon="pi pi-folder-open"
          :maxFileSize="10000000"
          :disabled="parsing || store.uploading"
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
          :label="store.uploading ? 'Stoppen' : 'Leeren'"
          :icon="store.uploading ? 'pi pi-stop' : 'pi pi-trash'"
          :severity="store.uploading ? 'warn' : 'danger'"
          text
          size="small"
          @click="store.uploading ? store.stopUpload() : confirmClear()"
        />
      </div>
    </div>

    <Message v-if="lookupError" severity="warn" :closable="true" @close="lookupError = ''">
      {{ lookupError }}
    </Message>
    <Message v-if="parseError" severity="error" :closable="true" @close="parseError = ''">
      {{ parseError }}
    </Message>
    <Message v-if="uploadResult" :severity="uploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="uploadResult = null">
      {{ uploadResult.updated }} Einträge aktualisiert
      <span v-if="uploadResult.failed > 0">, {{ uploadResult.failed }} fehlgeschlagen</span>
    </Message>

    <Message v-if="store.rows.length === 0" severity="info" :closable="false" class="hint-msg">
      CSV-Datei (z.&nbsp;B. <strong>{{ beispieldatei }}</strong>) mit den Spalten <strong>Nachname</strong>,
      <strong>Vorname</strong>, <strong>Geburtsdatum</strong> (oder <strong>Schüler-ID</strong>),
      <strong>{{ eintragLabel }}</strong> (oder <strong>{{ idSpalten[0] }}</strong>), <strong>Abgefragt</strong>
      und <strong>Zugestimmt</strong> (J/N) laden.
      Leere Zellen ändern nichts. {{ hinweis }}
    </Message>

    <ag-grid-vue
      v-if="store.rows.length > 0"
      :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-table']"
      :rowData="store.rows"
      :columnDefs="columnDefs"
      :defaultColDef="defaultColDef"
      :tooltipShowDelay="400"
      :rowClassRules="rowClassRules"
      :getRowId="getRowId"
      rowSelection="multiple"
      :suppressRowClickSelection="true"
      @cell-value-changed="onCellChanged"
      @cell-clicked="onCellClicked"
      @grid-ready="onGridReady"
      @selection-changed="onSelectionChanged"
      :animateRows="true"
      :stopEditingWhenCellsLoseFocus="true"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { AgGridVue } from '@ag-grid-community/vue3'
import type { ColDef, GetRowIdParams, CellValueChangedEvent, CellClickedEvent, GridReadyEvent, GridApi } from '@ag-grid-community/core'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import Message from 'primevue/message'
import { useConfirm } from 'primevue/useconfirm'
import ImportStats from '@/components/ImportStats.vue'
import { useDarkMode } from '@/composables/useDarkMode'
import type { ZustimmungStore, ZustimmungUploadErgebnis } from '@/stores/zustimmungen'
import type { SchuelerZustimmungImportRow } from '@/models/SchuelerZustimmung'
import { parseSchuelerZustimmungCsv } from '@/utils/csvParser'

const props = defineProps<{
  store: ZustimmungStore
  /** Überschrift der Katalogspalte, z. B. „Einwilligungsart“ */
  eintragLabel: string
  /** Akzeptierte Spaltennamen der Katalogspalte in der Datei */
  eintragSpalten: string[]
  /** Akzeptierte Spaltennamen der ID-Spalte; der erste wird im Hinweistext genannt */
  idSpalten: string[]
  beispieldatei: string
  hinweis?: string
}>()

// Der Store wird je Tab fest übergeben und wechselt nicht
const store = props.store
const confirm = useConfirm()
const { isDark } = useDarkMode()

const parsing = ref(false)
const parseError = ref('')
const lookupError = ref('')
const uploadResult = ref<ZustimmungUploadErgebnis | null>(null)
const gridApi = ref<GridApi | null>(null)
const fileKey = ref(0)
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
  lookupError.value = ''
  uploadResult.value = null
  try {
    const rows = await parseSchuelerZustimmungCsv(file, props.eintragSpalten, props.idSpalten)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    if (!store.lookupLoaded) {
      const result = await store.loadLookup()
      if (result.error) lookupError.value = `Schülerliste und Katalog konnten nicht geladen werden: ${result.error} — Abgleich nicht möglich.`
    }
    store.setRows(rows)
  } catch (e) {
    parseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    // Ohne neuen Key ließe sich dieselbe Datei nicht erneut laden
    fileKey.value++
    parsing.value = false
  }
}

async function handleReloadLookup(): Promise<void> {
  lookupError.value = ''
  const result = await store.loadLookup(true)
  if (result.error) {
    lookupError.value = result.error
  } else if (store.rows.length > 0) {
    store.resolveAndValidate()
    // Zeilen werden in place geprüft → Zellen und Zeilenfarben neu zeichnen
    gridApi.value?.redrawRows()
  }
}

async function handleUploadAll(): Promise<void> {
  uploadResult.value = null
  const selected = gridApi.value?.getSelectedRows() ?? []
  const selectedIds = selected.length > 0 ? new Set(selected.map((r: { _id: string }) => r._id)) : undefined
  uploadResult.value = await store.uploadAll(selectedIds)
  gridApi.value?.redrawRows()
}

function confirmClear(): void {
  confirm.require({
    message: 'Alle geladenen Importdaten verwerfen?',
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, leeren',
    rejectLabel: 'Abbrechen',
    accept: () => { store.clear(); selectedCount.value = 0 },
  })
}

function onCellChanged(event: CellValueChangedEvent<SchuelerZustimmungImportRow>): void {
  if (event.data) {
    store.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue ?? '' })
    gridApi.value?.redrawRows()
  }
}

function onCellClicked(event: CellClickedEvent<SchuelerZustimmungImportRow>): void {
  if (event.colDef.colId === 'loeschen' && event.data && !event.data._sent && !store.uploading) {
    store.deleteRow(event.data._id)
    gridApi.value?.redrawRows()
  }
}

function getRowId(params: GetRowIdParams<SchuelerZustimmungImportRow>): string {
  return params.data._id
}

const rowClassRules = {
  'row-sent':  (params: { data?: SchuelerZustimmungImportRow }) => !!params.data?._sent,
  'row-error': (params: { data?: SchuelerZustimmungImportRow }) => !!params.data && !params.data._valid && !params.data._sent,
}

const defaultColDef: ColDef = {
  editable: (params) => !params.data._sent,
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 80,
}

const columnDefs = computed<ColDef<SchuelerZustimmungImportRow>[]>(() => {
  const hatSchuelerId = store.rows.some(r => !!r.schuelerId)
  const hatEintragId = store.rows.some(r => !!r.eintragId)
  const fehlerStyle = (feld: string) =>
    (p: { data?: SchuelerZustimmungImportRow }) => p.data?._fehlerFelder.includes(feld) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null
  const col = (field: keyof SchuelerZustimmungImportRow & string, headerName: string, width: number): ColDef<SchuelerZustimmungImportRow> =>
    ({ field, headerName, width, headerTooltip: headerName, cellStyle: fehlerStyle(field) })
  return [
    { ...col('nachname', 'Nachname', 150), pinned: 'left', checkboxSelection: true, headerCheckboxSelection: true },
    { ...col('vorname', 'Vorname', 130), pinned: 'left' },
    { ...col('geburtsdatum', 'Geburtsdatum', 130), pinned: 'left' },
    { ...col('schuelerId', 'Schüler-ID', 110), pinned: 'left', hide: !hatSchuelerId },
    {
      headerName: 'Abgleich', width: 120, pinned: 'left', editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerZustimmungImportRow }) => {
        switch (params.data._lookupStatus) {
          case 'ok':        return `<span style="color:#22c55e" title="ID: ${params.data._schuelerId}">✔ Gefunden</span>`
          case 'not_found': return '<span style="color:#ef4444">✖ Nicht gefunden</span>'
          case 'ambiguous': return '<span style="color:#f59e0b">⚠ Nicht eindeutig</span>'
          case 'mismatch':  return '<span style="color:#ef4444" title="Name/Geburtsdatum passen nicht zur Schüler-ID">✖ ID passt nicht</span>'
          default:          return '<span style="color:#94a3b8">⋯ Ausstehend</span>'
        }
      },
    },
    { ...col('eintragId', `ID ${props.eintragLabel}`, 180), hide: !hatEintragId },
    { ...col('eintrag', props.eintragLabel, 220), flex: 1 },
    col('abgefragt', 'Abgefragt', 120),
    col('zugestimmt', 'Zugestimmt', 130),
    {
      headerName: 'Importstatus', width: 140, editable: false,
      tooltipValueGetter: (params) => params.data?._errors.join('; '),
      cellRenderer: (params: { data: SchuelerZustimmungImportRow }) => {
        if (params.data._sent) return '<span style="color:#22c55e">✔ Gesendet</span>'
        if (!params.data._valid) return '<span style="color:#ef4444">✖ Fehler</span>'
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      colId: 'loeschen', headerName: '', width: 60, editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerZustimmungImportRow }) =>
        params.data._sent
          ? ''
          : '<button style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>',
    },
  ]
})
</script>

<style scoped>
.tab-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 0.5rem;
  min-height: 0;
}

.tab-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-left: auto;
}

.data-table {
  flex: 1;
  min-height: 400px;
}

.hint-msg {
  font-size: 0.82rem;
}
</style>
