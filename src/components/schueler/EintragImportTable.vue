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
          v-tooltip.top="'Schülerliste und Kataloge neu aus Datenbank laden'"
          icon="pi pi-refresh"
          severity="secondary"
          size="small"
          text
          :loading="store.lookupLoading"
          :disabled="store.uploading"
          @click="handleReloadLookup"
        />
        <Select
          v-model="duplikatModus"
          :options="DUPLIKAT_OPTIONEN"
          optionLabel="label"
          optionValue="value"
          size="small"
          :disabled="store.uploading"
          v-tooltip.top="'Was passieren soll, wenn der Eintrag beim Schüler bereits vorhanden ist'"
          style="width: 290px"
        />
        <FileUpload
          :key="fileKey"
          mode="basic"
          :auto="false"
          :multiple="!!parseDateien"
          accept=".csv,.dat"
          chooseLabel="Datei laden"
          chooseIcon="pi pi-folder-open"
          :maxFileSize="10000000"
          :disabled="parsing || store.uploading"
          @select="onFileSelect"
        />
        <Button
          v-tooltip.top="sendenGesperrt"
          :label="store.uploading ? `${store.uploadProgress} / ${store.uploadTotal}` : selectedCount > 0 ? `${selectedCount} senden` : 'Alles senden'"
          icon="pi pi-upload"
          size="small"
          :disabled="store.validCount === 0 || store.uploading || !!sendenGesperrt"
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

    <slot name="meldungen" />

    <Message v-if="info" severity="info" :closable="true" @close="info = ''">
      {{ info }}
    </Message>
    <Message v-if="lookupError" severity="warn" :closable="true" @close="lookupError = ''">
      {{ lookupError }}
    </Message>
    <Message v-if="parseError" severity="error" :closable="true" @close="parseError = ''">
      {{ parseError }}
    </Message>
    <Message v-if="uploadResult" :severity="uploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="uploadResult = null">
      {{ uploadResult.sent }} Einträge angelegt
      <span v-if="uploadResult.updated > 0">, {{ uploadResult.updated }} überschrieben</span>
      <span v-if="uploadResult.skipped > 0">, {{ uploadResult.skipped }} übersprungen (bereits vorhanden)</span>
      <span v-if="uploadResult.failed > 0">, {{ uploadResult.failed }} fehlgeschlagen</span>
    </Message>

    <Message v-if="store.rows.length === 0" severity="info" :closable="false" class="hint-msg">
      <slot />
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
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model'
import { ModuleRegistry, type ColDef, type GetRowIdParams, type CellValueChangedEvent, type CellClickedEvent, type GridReadyEvent, type GridApi } from '@ag-grid-community/core'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import Message from 'primevue/message'
import Select from 'primevue/select'
import { useConfirm } from 'primevue/useconfirm'
import ImportStats from '@/components/ImportStats.vue'
import { useDarkMode } from '@/composables/useDarkMode'
import type { DuplikatImportModus, EintragUploadErgebnis } from '@/stores/eintragImport'
import type { SchuelerImportZeile } from '@/models/SchuelerImportZeile'
import type { ImportSpalte, EintragStore } from '@/components/schueler/importSpalten'

// Selbst registrieren: die Tabelle wird auch außerhalb von SchuelerView genutzt (z. B. Abiturdaten)
ModuleRegistry.registerModules([ClientSideRowModelModule])

const props = defineProps<{
  store: EintragStore
  /** Spalten nach den Angaben zum Schüler; Spalten ohne Werte werden ausgeblendet, außer immer = true */
  spalten: ImportSpalte[]
  parse: (file: File) => Promise<SchuelerImportZeile[]>
  /** Gesetzt = mehrere Dateien auf einmal wählbar, sie werden gemeinsam eingelesen */
  parseDateien?: (files: File[]) => Promise<SchuelerImportZeile[]>
  /** Gesetzt = Senden nicht möglich; der Text erscheint als Tooltip */
  sendenGesperrt?: string
  /** true = die Datei gehört in eine andere Ansicht und wird dorthin weitergereicht */
  istFremdeDatei?: (file: File) => Promise<boolean>
}>()

const emit = defineEmits<{ fremdeDatei: [file: File] }>()

const DUPLIKAT_OPTIONEN: { label: string; value: DuplikatImportModus }[] = [
  { label: 'Vorhandene Einträge überspringen',  value: 'ueberspringen' },
  { label: 'Vorhandene Einträge überschreiben', value: 'ueberschreiben' },
]

// Store und Spalten werden je Ansicht fest übergeben und wechseln nicht
const store = props.store
const confirm = useConfirm()
const { isDark } = useDarkMode()

const duplikatModus = ref<DuplikatImportModus>('ueberspringen')
const parsing = ref(false)
const parseError = ref('')
const lookupError = ref('')
const uploadResult = ref<EintragUploadErgebnis | null>(null)
const info = ref('')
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
  const parseDateien = props.parseDateien
  if (parseDateien && event.files.length > 0) {
    await lade(() => parseDateien(event.files))
    return
  }
  const file = event.files[0]
  if (!file) return
  if (await props.istFremdeDatei?.(file)) {
    // Die hier geladenen Zeilen bleiben erhalten
    fileKey.value++
    emit('fremdeDatei', file)
    return
  }
  await ladeDatei(file)
}

async function ladeDatei(file: File, hinweis = ''): Promise<void> {
  await lade(() => props.parse(file), hinweis)
}

async function lade(parse: () => Promise<SchuelerImportZeile[]>, hinweis = ''): Promise<void> {
  parsing.value = true
  parseError.value = ''
  lookupError.value = ''
  info.value = ''
  uploadResult.value = null
  try {
    const rows = await parse()
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    if (!store.lookupLoaded) {
      const result = await store.loadLookup()
      if (result.error) lookupError.value = `Schülerliste und Kataloge konnten nicht geladen werden: ${result.error} — Abgleich nicht möglich.`
    }
    // parse und Store gehören zur selben Datenart
    await (store.setRows as (r: SchuelerImportZeile[]) => Promise<void>)(rows)
    selectedCount.value = 0
    info.value = hinweis
  } catch (e) {
    parseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    // Ohne neuen Key ließe sich dieselbe Datei nicht erneut laden
    fileKey.value++
    parsing.value = false
  }
}

/** Zeilen werden in place geprüft → Zellen und Zeilenfarben neu zeichnen */
function neuZeichnen(): void {
  gridApi.value?.redrawRows()
}

defineExpose({ ladeDatei, neuZeichnen })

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
  uploadResult.value = await store.uploadAll(selectedIds, duplikatModus.value)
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

async function onCellChanged(event: CellValueChangedEvent<SchuelerImportZeile>): Promise<void> {
  if (event.data) {
    await store.updateRow(event.data._id, { [event.colDef.field as string]: String(event.newValue ?? '') })
    gridApi.value?.redrawRows()
  }
}

function onCellClicked(event: CellClickedEvent<SchuelerImportZeile>): void {
  if (event.colDef.colId === 'loeschen' && event.data && !event.data._sent && !store.uploading) {
    store.deleteRow(event.data._id)
    gridApi.value?.redrawRows()
  }
}

function getRowId(params: GetRowIdParams<SchuelerImportZeile>): string {
  return params.data._id
}

const rowClassRules = {
  'row-sent':  (params: { data?: SchuelerImportZeile }) => !!params.data?._sent,
  'row-error': (params: { data?: SchuelerImportZeile }) => !!params.data && !params.data._valid && !params.data._sent,
}

const defaultColDef: ColDef = {
  editable: (params) => !params.data._sent,
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 80,
}

const columnDefs = computed<ColDef<SchuelerImportZeile>[]>(() => {
  const rows = store.rows as unknown as Record<string, unknown>[]
  const col = ({ feld, titel, breite, immer, nurAnzeige, langtext }: ImportSpalte): ColDef<SchuelerImportZeile> => ({
    field: feld as keyof SchuelerImportZeile,
    ...(nurAnzeige ? { editable: false } : {}),
    ...(langtext ? { tooltipField: feld as keyof SchuelerImportZeile } : {}),
    headerName: titel,
    headerTooltip: titel,
    width: breite,
    hide: !immer && !rows.some(r => !!r[feld]),
    cellStyle: (p) => p.data?._fehlerFelder.includes(feld) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null,
  })
  return [
    { ...col({ feld: 'nachname', titel: 'Nachname', breite: 150, immer: true }), pinned: 'left', checkboxSelection: true, headerCheckboxSelection: true },
    { ...col({ feld: 'vorname', titel: 'Vorname', breite: 130, immer: true }), pinned: 'left' },
    { ...col({ feld: 'geburtsdatum', titel: 'Geburtsdatum', breite: 130, immer: true }), pinned: 'left' },
    { ...col({ feld: 'schuelerId', titel: 'Schüler-ID', breite: 110 }), pinned: 'left' },
    {
      headerName: 'Abgleich', width: 120, pinned: 'left', editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerImportZeile }) => {
        switch (params.data._lookupStatus) {
          case 'ok':        return `<span style="color:#22c55e" title="ID: ${params.data._schuelerId}">✔ Gefunden</span>`
          case 'not_found': return '<span style="color:#ef4444">✖ Nicht gefunden</span>'
          case 'ambiguous': return '<span style="color:#f59e0b">⚠ Nicht eindeutig</span>'
          case 'mismatch':  return '<span style="color:#ef4444" title="Name/Geburtsdatum passen nicht zur Schüler-ID">✖ ID passt nicht</span>'
          default:          return '<span style="color:#94a3b8">⋯ Ausstehend</span>'
        }
      },
    },
    ...props.spalten.map(col),
    {
      headerName: 'Importstatus', width: 150, editable: false,
      tooltipValueGetter: (params) => params.data?._errors.join('; '),
      cellRenderer: (params: { data: SchuelerImportZeile }) => {
        if (params.data._result === 'uebersprungen') return '<span style="color:#f59e0b">⏭ Übersprungen</span>'
        if (params.data._result === 'ueberschrieben') return '<span style="color:#3b82f6">✎ Überschrieben</span>'
        if (params.data._sent) return '<span style="color:#22c55e">✔ Angelegt</span>'
        if (!params.data._valid) return '<span style="color:#ef4444">✖ Fehler</span>'
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      colId: 'loeschen', headerName: '', width: 60, editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerImportZeile }) =>
        params.data._sent
          ? ''
          : '<button style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>',
    },
  ]
})
</script>

<style scoped src="./importTab.css"></style>
