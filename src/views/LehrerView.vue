<template>
  <div class="table-view">
    <div class="table-header">
      <div class="header-left">
        <Button
          icon="pi pi-arrow-left"
          text
          rounded
          @click="router.push({ name: 'import' })"
          aria-label="Zurück"
        />
        <h2>Lehrerdaten</h2>
      </div>
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="stammdaten">
          Stammdaten
          <Badge v-if="store.totalCount > 0" :value="store.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="personaldaten">
          Personaldaten
          <Badge v-if="pdStore.totalCount > 0" :value="pdStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="abschnittsdaten">
          Abschnittsdaten
          <Badge v-if="adStore.totalCount > 0" :value="adStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="stunden">
          Stunden und Funktionen
          <Badge v-if="stStore.totalCount > 0" :value="stStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="lehraemter">
          Lehrämter
          <Badge v-if="laeStore.totalCount > 0" :value="laeStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="faecher">
          Unterrichtsfächer
          <Badge v-if="ufStore.totalCount > 0" :value="ufStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="einwilligungen">
          Einwilligungen
          <Badge v-if="ewStore.totalCount > 0" :value="ewStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="lernplattformen">
          Lernplattformen
          <Badge v-if="lpStore.totalCount > 0" :value="lpStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
      </TabList>

      <TabPanels>
        <TabPanel value="stammdaten">
          <div class="tab-content">
            <div class="tab-actions">
              <ImportStats
                :total="store.totalCount"
                :valid="store.validCount"
                :errors="store.errorCount"
                :sent="store.sentCount"
              />
              <div class="action-buttons">
                <FileUpload
                  :key="fileKey"
                  mode="basic"
                  :auto="false"
                  :multiple="false"
                  accept=".csv,.xlsx,.xls,.dat"
                  chooseLabel="Datei laden"
                  chooseIcon="pi pi-folder-open"
                  :maxFileSize="10000000"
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
                  :label="store.uploading ? 'Stoppen' : 'Leeren'"
                  :icon="store.uploading ? 'pi pi-stop' : 'pi pi-trash'"
                  :severity="store.uploading ? 'warn' : 'danger'"
                  size="small"
                  text
                  @click="store.uploading ? store.stopUpload() : confirmClear()"
                />
              </div>
            </div>

            <Message v-if="parseError" severity="error" :closable="true" @close="parseError = ''">
              {{ parseError }}
            </Message>

            <FehlendeOrteHinweis v-if="store.totalCount > 0" :pruefung="ortPruefung" />

            <Message v-if="uploadResult" :severity="uploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="uploadResult = null">
              {{ uploadResult.sent }} Datensätze übertragen
              <span v-if="uploadResult.failed > 0">, {{ uploadResult.failed }} fehlgeschlagen</span>
            </Message>

            <ag-grid-vue
              :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-table']"
              :rowData="store.rows"
              :columnDefs="columnDefs"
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
        </TabPanel>

        <TabPanel value="personaldaten">
          <PersonaldatenImportTab :store="pdStore" />
        </TabPanel>

        <TabPanel value="abschnittsdaten">
          <AbschnittsdatenImportTab :store="adStore" />
        </TabPanel>

        <TabPanel value="stunden">
          <LehrerEintraegeImportTab :store="stStore" />
        </TabPanel>

        <TabPanel value="lehraemter">
          <LehraemterImportTab :store="laeStore" />
        </TabPanel>

        <TabPanel value="faecher">
          <UnterrichtsfaecherImportTab :store="ufStore" />
        </TabPanel>

        <TabPanel value="einwilligungen">
          <ZustimmungImportTab
            :store="ewStore"
            person="lehrer"
            eintragLabel="Einwilligungsart"
            :eintragSpalten="['einwilligungsart', 'einwilligung']"
            :idSpalten="['idEinwilligung', 'idEinwilligungsart']"
            beispieldatei="lehrer-einwilligungen.csv"
            hinweis="Die Einwilligungsart muss im Katalog der Schule für Lehrkräfte vorhanden sein (Bezeichnung oder Schlüssel)."
          />
        </TabPanel>

        <TabPanel value="lernplattformen">
          <ZustimmungImportTab
            :store="lpStore"
            person="lehrer"
            eintragLabel="Lernplattform"
            :eintragSpalten="['lernplattform']"
            :idSpalten="['idLernplattform']"
            beispieldatei="lehrer-lernplattformen.csv"
            hinweis="„Zugestimmt“ ist die Einwilligung zur Nutzung. Benutzername und Initialkennwort können nicht importiert werden."
          />
        </TabPanel>
      </TabPanels>
    </Tabs>

    <ConfirmDialog />

    <LehrerColumnMappingDialog
      v-if="showMappingDialog"
      :unmappedHeaders="store.unmappedHeaders"
      :sampleRows="store.rows.slice(0, 3)"
      @confirm="onMappingConfirm"
      @skip="showMappingDialog = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { AgGridVue } from '@ag-grid-community/vue3'
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model'
import { ModuleRegistry, type ColDef, type GetRowIdParams, type CellValueChangedEvent, type GridReadyEvent, type GridApi } from '@ag-grid-community/core'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import Message from 'primevue/message'
import ConfirmDialog from 'primevue/confirmdialog'
import Badge from 'primevue/badge'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import PersonaldatenImportTab from '@/components/person/PersonaldatenImportTab.vue'
import ZustimmungImportTab from '@/components/person/ZustimmungImportTab.vue'
import AbschnittsdatenImportTab from '@/components/person/AbschnittsdatenImportTab.vue'
import LehrerEintraegeImportTab from '@/components/person/LehrerEintraegeImportTab.vue'
import { useLehrerAbschnittsdatenStore, useLehrerEintraegeStore } from '@/stores/lehrerAbschnitt'
import LehraemterImportTab from '@/components/person/LehraemterImportTab.vue'
import UnterrichtsfaecherImportTab from '@/components/person/UnterrichtsfaecherImportTab.vue'
import { useLehraemterStore, useUnterrichtsfaecherStore } from '@/stores/lehrerQualifikation'
import { useLehrerPersonaldatenStore } from '@/stores/lehrerPersonaldaten'
import { useLehrerEinwilligungenStore, useLehrerLernplattformenStore } from '@/stores/zustimmungen'
import { useConfirm } from 'primevue/useconfirm'
import { useLehrerStore } from '@/stores/lehrer'
import { type LehrerImportRow } from '@/models/Lehrer'
import ImportStats from '@/components/ImportStats.vue'
import LehrerColumnMappingDialog from '@/components/LehrerColumnMappingDialog.vue'
import FehlendeOrteHinweis from '@/components/orte/FehlendeOrteHinweis.vue'
import { useFehlendeOrte } from '@/composables/useFehlendeOrte'
import { useDarkMode } from '@/composables/useDarkMode'
import { parseLehrerCsv } from '@/utils/csvParser'
import { parseLehrerXlsx } from '@/utils/xlsxParser'

ModuleRegistry.registerModules([ClientSideRowModelModule])

const router = useRouter()
const store = useLehrerStore()
const pdStore = useLehrerPersonaldatenStore()
const adStore = useLehrerAbschnittsdatenStore()
const stStore = useLehrerEintraegeStore()
const laeStore = useLehraemterStore()
const ufStore = useUnterrichtsfaecherStore()
const ewStore = useLehrerEinwilligungenStore()
const lpStore = useLehrerLernplattformenStore()
const activeTab = ref('stammdaten')
const confirm = useConfirm()
const { isDark } = useDarkMode()
const uploadResult = ref<{ sent: number; failed: number } | null>(null)
const parseError = ref('')
const parsing = ref(false)
const fileKey = ref(0)
const showMappingDialog = ref(false)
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
  try {
    const isXlsx = /\.(xlsx|xls)$/i.test(file.name)
    const { rows, unmappedHeaders } = isXlsx ? await parseLehrerXlsx(file) : await parseLehrerCsv(file)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    store.setRows(rows, unmappedHeaders)
    store.validateAll()
    if (unmappedHeaders.length > 0) showMappingDialog.value = true
    // Neu laden, damit inzwischen angelegte Orte berücksichtigt werden
    ortPruefung.laden()
  } catch (e) {
    parseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    parsing.value = false
  }
}

// ── Vorabprüfung Wohnorte ─────────────────────────────────────────────────────
const ortPruefung = useFehlendeOrte(
  computed(() => store.rows),
  (id, plz, ort) => store.updateRow(id, { plz, ort }),
)

// Zellfarben hängen vom Ortskatalog ab, den AG Grid nicht beobachtet
watch(ortPruefung.fehlende, () => {
  gridApi.value?.refreshCells({ columns: ['plz', 'ort'], force: true })
})

function ortZellStil(p: { data?: LehrerImportRow }) {
  return ortPruefung.ortFehlt(p.data) ? { background: isDark.value ? '#78350f' : '#fef3c7' } : null
}

const defaultColDef: ColDef = {
  editable: (params) => !params.data._sent,
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 80,
}

const columnDefs = computed<ColDef<LehrerImportRow>[]>(() => [
  { field: 'kuerzel', headerName: 'Kürzel', width: 100, pinned: 'left',
    checkboxSelection: true, headerCheckboxSelection: true,
    cellStyle: (p) => p.data?._errors.some(e => e.includes('Kürzel')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
  { field: 'nachname', headerName: 'Nachname', width: 150, pinned: 'left',
    cellStyle: (p) => p.data?._errors.some(e => e.includes('Nachname')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
  { field: 'vorname', headerName: 'Vorname', width: 150, pinned: 'left',
    cellStyle: (p) => p.data?._errors.some(e => e.includes('Vorname')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
  { field: 'personalTyp', headerName: 'Typ', width: 130 },
  { field: 'anrede', headerName: 'Anrede', width: 100 },
  { field: 'titel', headerName: 'Titel', width: 90 },
  { field: 'amtsbezeichnung', headerName: 'Amtsbezeichnung', width: 160 },
  { field: 'geschlecht', headerName: 'Geschlecht', width: 110 },
  { field: 'geburtsdatum', headerName: 'Geburtsdatum', width: 140 },
  { field: 'staatsangehoerigkeitID', headerName: 'Staatsangehörigkeit', width: 170 },
  { field: 'emailDienstlich', headerName: 'E-Mail dienstlich', flex: 2,
    cellStyle: (p) => p.data?._errors.some(e => e.includes('E-Mail dienstlich')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
  { field: 'emailPrivat', headerName: 'E-Mail privat', flex: 2,
    cellStyle: (p) => p.data?._errors.some(e => e.includes('E-Mail privat')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
  { field: 'strassenname', headerName: 'Straße', flex: 1.5 },
  { field: 'hausnummer', headerName: 'Haus-Nr.', width: 90 },
  { field: 'hausnummerZusatz', headerName: 'Zusatz', width: 80 },
  { field: 'plz', headerName: 'PLZ', width: 80, cellStyle: ortZellStil },
  { field: 'ort', headerName: 'Ort', flex: 1, cellStyle: ortZellStil },
  { field: 'telefon', headerName: 'Telefon', width: 140 },
  { field: 'telefonMobil', headerName: 'Mobil', width: 140 },
  { field: 'istSichtbar', headerName: 'Sichtbar', width: 100 },
  { field: 'istRelevantFuerStatistik', headerName: 'Statistik', width: 100 },
  {
    headerName: 'Status',
    width: 100,
    editable: false,
    cellRenderer: (params: { data: LehrerImportRow }) => {
      if (params.data._sent) return '<span style="color:#22c55e">✔ Gesendet</span>'
      if (!params.data._valid) return `<span style="color:#ef4444" title="${params.data._errors.join('; ')}">✖ Fehler</span>`
      return '<span style="color:#f59e0b">● Bereit</span>'
    },
  },
  {
    headerName: '',
    width: 60,
    editable: false,
    sortable: false,
    filter: false,
    cellRenderer: (params: { data: LehrerImportRow }) =>
      params.data._sent
        ? ''
        : `<button onclick="window.__deleteLehrer('${params.data._id}')" style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>`,
  },
  // ── Nicht zugeordnete Spalten (amber) ────────────────────────────────────
  ...store.unmappedHeaders.map(header => ({
    headerName: header,
    headerClass: 'col-unmapped-header',
    cellClass: 'col-unmapped-cell',
    editable: false,
    width: 130,
    sortable: true,
    filter: true,
    valueGetter: (params: { data?: LehrerImportRow }) => params.data?._rawData?.[header] ?? '',
  })),
])

const rowClassRules = {
  'row-sent': (params: { data: LehrerImportRow }) => params.data._sent,
  'row-error': (params: { data: LehrerImportRow }) => !params.data._valid && !params.data._sent,
}

function getRowId(params: GetRowIdParams<LehrerImportRow>): string {
  return params.data._id
}

function onCellChanged(event: CellValueChangedEvent<LehrerImportRow>): void {
  if (event.data) {
    store.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue })
  }
}

;(window as unknown as Record<string, unknown>).__deleteLehrer = (id: string) => {
  store.deleteRow(id)
}

function onMappingConfirm(mapping: Record<string, string>): void {
  showMappingDialog.value = false
  store.applyColumnMapping(mapping)
}

async function handleUploadAll(): Promise<void> {
  uploadResult.value = null
  const selected = gridApi.value?.getSelectedRows() ?? []
  const selectedIds = selected.length > 0 ? new Set(selected.map((r: { _id: string }) => r._id)) : undefined
  uploadResult.value = await store.uploadAll(selectedIds)
}

function confirmClear(): void {
  confirm.require({
    message: 'Alle Lehrerdaten verwerfen?',
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, leeren',
    rejectLabel: 'Abbrechen',
    accept: () => { store.clear(); fileKey.value++ },
  })
}
</script>

<style>
.row-sent { opacity: 0.6; }
.row-error { background-color: #fff5f5 !important; }
.dark .row-error { background-color: #3b0c0c !important; }

.ag-theme-quartz .col-unmapped-header .ag-header-cell-label,
.ag-theme-quartz .col-unmapped-header {
  color: #92400e;
  background-color: #fffbeb;
}
.ag-theme-quartz-dark .col-unmapped-header .ag-header-cell-label,
.ag-theme-quartz-dark .col-unmapped-header {
  color: #fcd34d;
  background-color: #1c1408;
}
.col-unmapped-cell {
  color: #92400e;
}
.ag-theme-quartz-dark .col-unmapped-cell {
  color: #fcd34d;
}
</style>

<style scoped>
.table-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 0.75rem;
  padding: 0.75rem 1.5rem;
}

.table-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

h2 {
  margin: 0;
  font-size: 1.6rem;
}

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

.tab-badge {
  margin-left: 0.4rem;
}

:deep(.p-tabs),
:deep(.p-tabpanels),
:deep(.p-tabpanel) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

:deep(.p-tabpanel) {
  padding: 0;
}

:deep(.action-buttons .p-button),
:deep(.p-fileupload-basic .p-button) {
  padding: 0.35rem 0.75rem;
  font-size: 0.9rem;
}

:deep(.action-buttons .p-button .p-button-icon),
:deep(.p-fileupload-basic .p-button .p-button-icon) {
  font-size: 0.9rem;
}

:deep(.p-fileupload-label),
:deep(.p-fileupload-basic-content > span:not([class*="p-button"])) {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}
:deep(.p-fileupload-basic .p-button .p-button-icon) {
  font-size: 0.9rem;
}

.data-table {
  flex: 1;
  min-height: 400px;
}
</style>
