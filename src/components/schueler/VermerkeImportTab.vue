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
        <Select
          v-model="duplikatModus"
          :options="DUPLIKAT_OPTIONEN"
          optionLabel="label"
          optionValue="value"
          size="small"
          :disabled="store.uploading"
          v-tooltip.top="'Was passieren soll, wenn der Schüler einen Vermerk mit gleicher Vermerkart und gleichem Text bereits hat'"
          style="width: 290px"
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

    <!-- Dauerhafter Hinweis: Auch unter vorhandenen Vermerkarten kann jeder Inhalt stehen -->
    <Message severity="warn" icon="pi pi-shield" :closable="false" class="hint-msg">
      Vermerke sind Freitext. Importieren Sie nur Inhalte, die Ihre Schule speichern darf, und prüfen Sie
      die Texte vorher, besonders bei Altdaten aus anderen Programmen.
    </Message>

    <Message v-if="store.neueVermerkarten.length > 0" severity="warn" :closable="false" class="hint-msg">
      <div class="neue-arten">
        <span>
          {{ store.neueVermerkarten.length === 1 ? '1 Vermerkart steht' : `${store.neueVermerkarten.length} Vermerkarten stehen` }}
          nicht im Katalog der Schule.
          <template v-if="offeneArten > 0">
            Zeilen mit {{ offeneArten === 1 ? 'einer noch nicht freigegebenen Vermerkart' : `${offeneArten} noch nicht freigegebenen Vermerkarten` }}
            werden nicht importiert.
          </template>
          <template v-else>Alle sind zugeordnet oder zum Anlegen bestätigt.</template>
        </span>
        <Button label="Prüfen" icon="pi pi-search" size="small" severity="warn" :disabled="store.uploading" @click="showArtenDialog = true" />
      </div>
    </Message>

    <NeueVermerkartenDialog
      v-if="showArtenDialog"
      :neue="store.neueVermerkarten"
      :optionen="store.vermerkartOptionen"
      :entscheidungen="store.entscheidungen"
      @confirm="onArtenEntschieden"
      @cancel="showArtenDialog = false"
    />

    <Message v-if="lookupError" severity="warn" :closable="true" @close="lookupError = ''">
      {{ lookupError }}
    </Message>
    <Message v-if="parseError" severity="error" :closable="true" @close="parseError = ''">
      {{ parseError }}
    </Message>
    <Message v-if="uploadResult" :severity="uploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="uploadResult = null">
      {{ uploadResult.sent }} Vermerke angelegt
      <span v-if="uploadResult.neueVermerkarten > 0">, {{ uploadResult.neueVermerkarten }} Vermerkart(en) neu im Katalog</span>
      <span v-if="uploadResult.skipped > 0">, {{ uploadResult.skipped }} übersprungen (bereits vorhanden)</span>
      <span v-if="uploadResult.failed > 0">, {{ uploadResult.failed }} fehlgeschlagen</span>
    </Message>

    <Message v-if="store.rows.length === 0" severity="info" :closable="false" class="hint-msg">
      CSV-Datei (z.&nbsp;B. <strong>schueler-vermerke.csv</strong>) mit den Spalten <strong>Nachname</strong>,
      <strong>Vorname</strong>, <strong>Geburtsdatum</strong> (oder <strong>Schüler-ID</strong>),
      <strong>Vermerkart</strong> (oder <strong>idVermerkart</strong>) und <strong>Vermerk</strong> laden.
      Unbekannte Vermerkarten werden nur nach Ihrer Bestätigung angelegt. Als Datum eines Vermerks setzt der
      SVWS-Server immer den Tag des Imports.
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
import Select from 'primevue/select'
import { useConfirm } from 'primevue/useconfirm'
import ImportStats from '@/components/ImportStats.vue'
import NeueVermerkartenDialog from '@/components/schueler/NeueVermerkartenDialog.vue'
import { useDarkMode } from '@/composables/useDarkMode'
import { useVermerkeStore, type VermerkDuplikatModus, type VermerkUploadErgebnis } from '@/stores/vermerke'
import type { SchuelerVermerkImportRow, VermerkartEntscheidung } from '@/models/SchuelerVermerk'
import { parseSchuelerVermerkCsv } from '@/utils/csvParser'

const DUPLIKAT_OPTIONEN: { label: string; value: VermerkDuplikatModus }[] = [
  { label: 'Vorhandene Vermerke überspringen', value: 'ueberspringen' },
  { label: 'Vermerke immer neu anlegen',       value: 'neu' },
]

const store = useVermerkeStore()
const confirm = useConfirm()
const { isDark } = useDarkMode()

const duplikatModus = ref<VermerkDuplikatModus>('ueberspringen')
const parsing = ref(false)
const parseError = ref('')
const lookupError = ref('')
const uploadResult = ref<VermerkUploadErgebnis | null>(null)
const gridApi = ref<GridApi | null>(null)
const fileKey = ref(0)
const selectedCount = ref(0)

const showArtenDialog = ref(false)
const offeneArten = computed(() => store.neueVermerkarten.filter(n => !store.entscheidungen.has(n.schluessel)).length)

function onArtenEntschieden(entscheidungen: Map<string, VermerkartEntscheidung>): void {
  showArtenDialog.value = false
  store.setEntscheidungen(entscheidungen)
  gridApi.value?.redrawRows()
}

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
    const rows = await parseSchuelerVermerkCsv(file)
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

function onCellChanged(event: CellValueChangedEvent<SchuelerVermerkImportRow>): void {
  if (event.data) {
    store.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue ?? '' })
    gridApi.value?.redrawRows()
  }
}

function onCellClicked(event: CellClickedEvent<SchuelerVermerkImportRow>): void {
  if (event.colDef.colId === 'loeschen' && event.data && !event.data._sent && !store.uploading) {
    store.deleteRow(event.data._id)
    gridApi.value?.redrawRows()
  }
}

function getRowId(params: GetRowIdParams<SchuelerVermerkImportRow>): string {
  return params.data._id
}

const rowClassRules = {
  'row-sent':  (params: { data?: SchuelerVermerkImportRow }) => !!params.data?._sent,
  'row-error': (params: { data?: SchuelerVermerkImportRow }) => !!params.data && !params.data._valid && !params.data._sent,
}

const defaultColDef: ColDef = {
  editable: (params) => !params.data._sent,
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 80,
}

const columnDefs = computed<ColDef<SchuelerVermerkImportRow>[]>(() => {
  const hatSchuelerId = store.rows.some(r => !!r.schuelerId)
  const hatVermerkartId = store.rows.some(r => !!r.vermerkartId)
  const hatDatum = store.rows.some(r => !!r.datum)
  const fehlerStyle = (feld: string) =>
    (p: { data?: SchuelerVermerkImportRow }) => p.data?._fehlerFelder.includes(feld) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null
  const col = (field: keyof SchuelerVermerkImportRow & string, headerName: string, width: number): ColDef<SchuelerVermerkImportRow> =>
    ({ field, headerName, width, headerTooltip: headerName, cellStyle: fehlerStyle(field) })
  return [
    { ...col('nachname', 'Nachname', 150), pinned: 'left', checkboxSelection: true, headerCheckboxSelection: true },
    { ...col('vorname', 'Vorname', 130), pinned: 'left' },
    { ...col('geburtsdatum', 'Geburtsdatum', 130), pinned: 'left' },
    { ...col('schuelerId', 'Schüler-ID', 110), pinned: 'left', hide: !hatSchuelerId },
    {
      headerName: 'Abgleich', width: 120, pinned: 'left', editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerVermerkImportRow }) => {
        switch (params.data._lookupStatus) {
          case 'ok':        return `<span style="color:#22c55e" title="ID: ${params.data._schuelerId}">✔ Gefunden</span>`
          case 'not_found': return '<span style="color:#ef4444">✖ Nicht gefunden</span>'
          case 'ambiguous': return '<span style="color:#f59e0b">⚠ Nicht eindeutig</span>'
          case 'mismatch':  return '<span style="color:#ef4444" title="Name/Geburtsdatum passen nicht zur Schüler-ID">✖ ID passt nicht</span>'
          default:          return '<span style="color:#94a3b8">⋯ Ausstehend</span>'
        }
      },
    },
    { ...col('vermerkartId', 'ID Vermerkart', 140), hide: !hatVermerkartId },
    {
      ...col('vermerkart', 'Vermerkart', 240),
      // Der Wert aus der Datei bleibt stehen; die Entscheidung wird dahinter angezeigt
      valueFormatter: (p) => {
        const entscheidung = p.data?._neueArt ? store.entscheidungen.get(p.data._neueArt) : undefined
        if (entscheidung?.typ === 'anlegen') return `${p.value} ✚ wird angelegt`
        if (entscheidung?.typ === 'zuordnen') {
          return `${p.value} → ${store.vermerkartOptionen.find(o => o.id === entscheidung.id)?.label ?? entscheidung.id}`
        }
        return p.value
      },
    },
    {
      ...col('bemerkung', 'Vermerk', 320), flex: 1, minWidth: 220, tooltipField: 'bemerkung',
      // Vermerke können lang und mehrzeilig sein
      cellEditor: 'agLargeTextCellEditor', cellEditorPopup: true,
      cellEditorParams: { maxLength: 100000, rows: 8, cols: 70 },
    },
    {
      field: 'datum', headerName: 'Datum', width: 130, editable: false, hide: !hatDatum,
      headerTooltip: 'Datum – wird nicht übertragen: Der SVWS-Server setzt den Tag des Imports',
      tooltipValueGetter: () => 'Wird nicht übertragen: Der SVWS-Server setzt den Tag des Imports',
      cellStyle: { color: '#94a3b8' },
    },
    {
      headerName: 'Importstatus', width: 140, editable: false,
      tooltipValueGetter: (params) => params.data?._errors.join('; '),
      cellRenderer: (params: { data: SchuelerVermerkImportRow }) => {
        if (params.data._result === 'uebersprungen') return '<span style="color:#f59e0b">⏭ Übersprungen</span>'
        if (params.data._sent) return '<span style="color:#22c55e">✔ Angelegt</span>'
        if (!params.data._valid && params.data._neueArt && !store.entscheidungen.has(params.data._neueArt)) {
          return '<span style="color:#f59e0b">⚠ Neue Vermerkart</span>'
        }
        if (!params.data._valid) return '<span style="color:#ef4444">✖ Fehler</span>'
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      colId: 'loeschen', headerName: '', width: 60, editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerVermerkImportRow }) =>
        params.data._sent
          ? ''
          : '<button style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>',
    },
  ]
})
</script>

<style scoped src="./importTab.css"></style>

<style scoped>
.neue-arten {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
</style>
