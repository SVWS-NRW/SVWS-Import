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
          v-tooltip.top="`${listeLabel} und Kataloge neu aus Datenbank laden`"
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
      <span v-if="uploadResult.created > 0">, {{ uploadResult.created }} angelegt</span>
      <span v-if="uploadResult.skipped > 0">, {{ uploadResult.skipped }} übersprungen (bereits vorhanden)</span>
      <span v-if="uploadResult.failed > 0">, {{ uploadResult.failed }} fehlgeschlagen</span>
    </Message>

    <Message v-if="store.rows.length === 0" severity="info" :closable="false" class="hint-msg">
      <slot name="hinweis" />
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
import type { PersonArt, PersonImportZeile } from '@/models/PersonImport'
import type { PersonImportErgebnis, PersonImportTabStore } from '@/stores/personImport'

export interface PersonImportSpalte {
  field: string
  headerName: string
  width: number
  flex?: number
  /** Spalte nur zeigen, wenn sie in der Datei gefüllt ist */
  nurWennGefuellt?: boolean
}

const props = defineProps<{
  store: PersonImportTabStore
  person: PersonArt
  /** Liest die Datei in die Zeilen des Stores ein */
  parse: (file: File) => Promise<PersonImportZeile[]>
  /** Fachliche Spalten rechts von der Zuordnung */
  spalten: PersonImportSpalte[]
}>()

const listeLabel = computed(() => props.person === 'schueler' ? 'Schülerliste' : 'Lehrerliste')

// Der Store wird je Tab fest übergeben und wechselt nicht
const store = props.store
const confirm = useConfirm()
const { isDark } = useDarkMode()

const parsing = ref(false)
const parseError = ref('')
const lookupError = ref('')
const uploadResult = ref<PersonImportErgebnis | null>(null)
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
    const rows = await props.parse(file)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    if (!store.lookupLoaded) {
      const result = await store.loadLookup()
      if (result.error) lookupError.value = `${listeLabel.value} und Kataloge konnten nicht geladen werden: ${result.error} — Abgleich nicht möglich.`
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

function onCellChanged(event: CellValueChangedEvent<PersonImportZeile>): void {
  if (event.data) {
    store.updateRow(event.data._id, { [event.colDef.field as string]: String(event.newValue ?? '') })
    gridApi.value?.redrawRows()
  }
}

function onCellClicked(event: CellClickedEvent<PersonImportZeile>): void {
  if (event.colDef.colId === 'loeschen' && event.data && !event.data._sent && !store.uploading) {
    store.deleteRow(event.data._id)
    gridApi.value?.redrawRows()
  }
}

function getRowId(params: GetRowIdParams<PersonImportZeile>): string {
  return params.data._id
}

const rowClassRules = {
  'row-sent':  (params: { data?: PersonImportZeile }) => !!params.data?._sent,
  'row-error': (params: { data?: PersonImportZeile }) => !!params.data && !params.data._valid && !params.data._sent,
}

const defaultColDef: ColDef = {
  editable: (params) => !params.data._sent,
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 80,
}

const columnDefs = computed<ColDef<PersonImportZeile>[]>(() => {
  const wert = (row: PersonImportZeile, feld: string) => String((row as unknown as Record<string, unknown>)[feld] ?? '')
  const gefuellt = (feld: string) => store.rows.some(r => !!wert(r, feld))
  const fehlerStyle = (feld: string) =>
    (p: { data?: PersonImportZeile }) => p.data?._fehlerFelder.includes(feld) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null
  const col = (field: string, headerName: string, width: number): ColDef<PersonImportZeile> =>
    ({ field: field as keyof PersonImportZeile & string, headerName, width, headerTooltip: headerName, cellStyle: fehlerStyle(field) })
  const markierbar = { pinned: 'left' as const, checkboxSelection: true, headerCheckboxSelection: true }
  const personSpalten: ColDef<PersonImportZeile>[] = props.person === 'schueler'
    ? [
        { ...col('nachname', 'Nachname', 150), ...markierbar },
        { ...col('vorname', 'Vorname', 130), pinned: 'left' },
        { ...col('geburtsdatum', 'Geburtsdatum', 130), pinned: 'left' },
        { ...col('personId', 'Schüler-ID', 110), pinned: 'left', hide: !gefuellt('personId') },
      ]
    : [
        { ...col('kuerzel', 'Kürzel', 120), ...markierbar },
        { ...col('nachname', 'Nachname', 150), pinned: 'left' },
        { ...col('vorname', 'Vorname', 130), pinned: 'left' },
        { ...col('personId', 'Lehrer-ID', 110), pinned: 'left', hide: !gefuellt('personId') },
      ]
  return [
    ...personSpalten,
    {
      headerName: 'Abgleich', width: 120, pinned: 'left', editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: PersonImportZeile }) => {
        switch (params.data._lookupStatus) {
          case 'ok':        return `<span style="color:#22c55e" title="ID: ${params.data._personId}">✔ Gefunden</span>`
          case 'not_found': return '<span style="color:#ef4444">✖ Nicht gefunden</span>'
          case 'ambiguous': return '<span style="color:#f59e0b">⚠ Nicht eindeutig</span>'
          case 'mismatch':  return '<span style="color:#ef4444" title="Die Angaben der Zeile passen nicht zusammen">✖ Passt nicht</span>'
          default:          return '<span style="color:#94a3b8">⋯ Ausstehend</span>'
        }
      },
    },
    ...props.spalten.map(s => ({
      ...col(s.field, s.headerName, s.width),
      flex: s.flex,
      hide: !!s.nurWennGefuellt && !gefuellt(s.field),
    })),
    {
      headerName: 'Importstatus', width: 140, editable: false,
      tooltipValueGetter: (params) => params.data?._errors.join('; '),
      cellRenderer: (params: { data: PersonImportZeile }) => {
        if (params.data._result === 'angelegt') return '<span style="color:#22c55e">✔ Angelegt</span>'
        if (params.data._result === 'ueberschrieben') return '<span style="color:#3b82f6">✎ Überschrieben</span>'
        if (params.data._result === 'uebersprungen') return '<span style="color:#f59e0b">⏭ Übersprungen</span>'
        if (params.data._sent) return '<span style="color:#22c55e">✔ Gesendet</span>'
        if (!params.data._valid) return '<span style="color:#ef4444">✖ Fehler</span>'
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      colId: 'loeschen', headerName: '', width: 60, editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: PersonImportZeile }) =>
        params.data._sent
          ? ''
          : '<button style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>',
    },
  ]
})
</script>

<style scoped src="../schueler/importTab.css"></style>
