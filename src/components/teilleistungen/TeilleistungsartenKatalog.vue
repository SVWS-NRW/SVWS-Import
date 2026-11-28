<template>
  <div class="katalog">
    <Message v-if="meldung" :severity="meldung.severity" :closable="true" @close="meldung = null">
      <div v-for="zeile in meldung.texte" :key="zeile">{{ zeile }}</div>
    </Message>

    <!-- ── Katalog der Schule ─────────────────────────────────────────── -->
    <div class="leiste">
      <h3>Katalog der Schule</h3>
      <div class="aktionen">
        <Button
          v-tooltip.top="'Katalog neu aus Datenbank laden'"
          icon="pi pi-refresh"
          severity="secondary"
          size="small"
          text
          :loading="store.loading"
          @click="laden"
        />
        <Button
          :label="auswahlKatalog > 0 ? `${auswahlKatalog} löschen` : 'Löschen'"
          icon="pi pi-trash"
          severity="danger"
          size="small"
          text
          :disabled="auswahlKatalog === 0 || beschaeftigt"
          @click="loeschenBestaetigen"
        />
      </div>
    </div>

    <form class="neu" @submit.prevent="anlegen">
      <InputText v-model="neu.bezeichnung" placeholder="Neue Teilleistungsart" :maxlength="TEILLEISTUNGSART_MAX_LAENGE" size="small" />
      <label>Sortierung <InputNumber v-model="neu.sortierung" :min="0" :useGrouping="false" size="small" inputClass="sortierung" /></label>
      <label><Checkbox v-model="neu.istSichtbar" binary /> sichtbar</label>
      <Button type="submit" label="Anlegen" icon="pi pi-plus" size="small" :disabled="!neu.bezeichnung.trim() || beschaeftigt" />
    </form>

    <ag-grid-vue
      :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'katalog-tabelle']"
      :rowData="store.arten"
      :columnDefs="katalogSpalten"
      :defaultColDef="standardSpalte"
      :getRowId="getArtId"
      rowSelection="multiple"
      :suppressRowClickSelection="true"
      :stopEditingWhenCellsLoseFocus="true"
      @grid-ready="(e: GridReadyEvent) => katalogApi = e.api"
      @selection-changed="auswahlKatalog = katalogApi?.getSelectedRows().length ?? 0"
      @row-data-updated="auswahlKatalog = katalogApi?.getSelectedRows().length ?? 0"
      @cell-value-changed="artGeaendert"
    />

    <!-- ── Import ─────────────────────────────────────────────────────── -->
    <div class="leiste">
      <h3>Teilleistungsarten importieren</h3>
      <ImportStats :total="store.totalCount" :valid="store.validCount" :errors="store.errorCount" :sent="store.sentCount" />
      <div class="aktionen">
        <FileUpload
          :key="fileKey"
          mode="basic"
          :auto="false"
          :multiple="false"
          accept=".csv,.dat"
          chooseLabel="Datei laden"
          chooseIcon="pi pi-folder-open"
          :maxFileSize="50000000"
          :disabled="parsing || beschaeftigt"
          @select="dateiGewaehlt"
        />
        <Button
          :label="store.uploading ? `${store.uploadProgress} / ${store.uploadTotal}` : auswahlImport > 0 ? `${auswahlImport} senden` : 'Alles senden'"
          icon="pi pi-upload"
          size="small"
          :disabled="store.validCount === 0 || store.uploading || !store.loaded"
          :loading="store.uploading"
          @click="senden"
        />
        <Button
          :label="store.uploading ? 'Stoppen' : 'Leeren'"
          :icon="store.uploading ? 'pi pi-stop' : 'pi pi-trash'"
          :severity="store.uploading ? 'warn' : 'danger'"
          text
          size="small"
          @click="store.uploading ? store.stopUpload() : leeren()"
        />
      </div>
    </div>

    <Message v-if="store.rows.length === 0" severity="info" :closable="false">
      CSV-Datei (z.&nbsp;B. <strong>teilleistungsarten.csv</strong>) mit <strong>bezeichnung</strong> und optional
      <strong>sortierung</strong> und <strong>sichtbar</strong> laden. Auch der Schild-NRW-Export
      <strong>SchuelerTeilleistungen.dat</strong> ist möglich: Daraus werden nur die verschiedenen Teilleistungsarten
      übernommen, keine Angaben zu Schülern.
    </Message>

    <ag-grid-vue
      v-else
      :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'import-tabelle']"
      :rowData="store.rows"
      :columnDefs="importSpalten"
      :defaultColDef="standardSpalte"
      :getRowId="getRowId"
      :rowClassRules="rowClassRules"
      :tooltipShowDelay="400"
      rowSelection="multiple"
      :suppressRowClickSelection="true"
      :stopEditingWhenCellsLoseFocus="true"
      @grid-ready="(e: GridReadyEvent) => importApi = e.api"
      @selection-changed="auswahlImport = importApi?.getSelectedRows().length ?? 0"
      @cell-value-changed="zeileGeaendert"
    />

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { AgGridVue } from '@ag-grid-community/vue3'
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model'
import { ModuleRegistry, type ColDef, type GetRowIdParams, type CellValueChangedEvent, type GridApi, type GridReadyEvent } from '@ag-grid-community/core'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import Message from 'primevue/message'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Checkbox from 'primevue/checkbox'
import ConfirmDialog from 'primevue/confirmdialog'
import { useConfirm } from 'primevue/useconfirm'
import ImportStats from '@/components/ImportStats.vue'
import { useDarkMode } from '@/composables/useDarkMode'
import { useTeilleistungsartenStore } from '@/stores/teilleistungsarten'
import {
  TEILLEISTUNGSART_MAX_LAENGE,
  TEILLEISTUNGSART_STANDARD_SORTIERUNG,
  type Teilleistungsart,
  type TeilleistungsartImportRow,
} from '@/models/Teilleistungsart'
import { parseTeilleistungsartenCsv } from '@/utils/csvParser'

ModuleRegistry.registerModules([ClientSideRowModelModule])

const store = useTeilleistungsartenStore()
const confirm = useConfirm()
const { isDark } = useDarkMode()

const meldung = ref<{ severity: 'success' | 'warn' | 'error'; texte: string[] } | null>(null)
const speichern = ref(false)
const beschaeftigt = computed(() => speichern.value || store.loading || store.uploading)
const katalogApi = ref<GridApi | null>(null)
const importApi = ref<GridApi | null>(null)
const auswahlKatalog = ref(0)
const auswahlImport = ref(0)
const parsing = ref(false)
const fileKey = ref(0)

const neu = reactive({ bezeichnung: '', sortierung: TEILLEISTUNGSART_STANDARD_SORTIERUNG as number | null, istSichtbar: true })

const fehlertext = (e: unknown) => e instanceof Error ? e.message : 'Unbekannter Fehler'

async function laden(): Promise<void> {
  try {
    await store.load()
    importApi.value?.redrawRows()
  } catch (e) {
    meldung.value = { severity: 'error', texte: [`Teilleistungsarten konnten nicht geladen werden: ${fehlertext(e)}`] }
  }
}

onMounted(laden)

async function anlegen(): Promise<void> {
  if (!neu.bezeichnung.trim() || beschaeftigt.value) return
  speichern.value = true
  try {
    const result = await store.create({
      bezeichnung: neu.bezeichnung,
      sortierung: neu.sortierung ?? TEILLEISTUNGSART_STANDARD_SORTIERUNG,
      istSichtbar: neu.istSichtbar,
    })
    if (result.success) {
      meldung.value = { severity: 'success', texte: [`„${neu.bezeichnung.trim()}“ wurde angelegt`] }
      neu.bezeichnung = ''
    } else {
      meldung.value = { severity: 'error', texte: [`Anlegen fehlgeschlagen: ${result.error}`] }
    }
  } catch (e) {
    meldung.value = { severity: 'error', texte: [fehlertext(e)] }
  } finally {
    speichern.value = false
  }
}

/** Änderungen in der Katalogtabelle werden sofort gespeichert */
async function artGeaendert(event: CellValueChangedEvent<Teilleistungsart>): Promise<void> {
  const art = event.data
  const feld = event.colDef.field as 'bezeichnung' | 'sortierung' | 'istSichtbar'
  if (!art || event.newValue === event.oldValue) return
  const wert = event.newValue
  // Die Tabelle zeigt bis zum erfolgreichen Speichern wieder den gespeicherten Wert
  Object.assign(art, { [feld]: event.oldValue })
  let fehler: string | undefined
  if (feld === 'sortierung' && !(Number.isInteger(wert) && wert >= 0)) {
    fehler = 'Sortierung muss eine ganze Zahl ab 0 sein'
  } else {
    speichern.value = true
    try {
      const result = await store.update(art.id, { [feld]: feld === 'bezeichnung' ? String(wert ?? '') : wert })
      if (!result.success) fehler = result.error
    } catch (e) {
      fehler = fehlertext(e)
    } finally {
      speichern.value = false
    }
  }
  if (fehler) meldung.value = { severity: 'error', texte: [`Ändern fehlgeschlagen: ${fehler}`] }
  katalogApi.value?.refreshCells({ force: true })
}

function loeschenBestaetigen(): void {
  const gewaehlt = (katalogApi.value?.getSelectedRows() ?? []) as Teilleistungsart[]
  if (gewaehlt.length === 0) return
  confirm.require({
    message: `${gewaehlt.length === 1 ? `Teilleistungsart „${gewaehlt[0].bezeichnung}“` : `${gewaehlt.length} Teilleistungsarten`} löschen? Verwendete Arten bleiben erhalten.`,
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, löschen',
    rejectLabel: 'Abbrechen',
    accept: async () => {
      speichern.value = true
      try {
        const { deleted, errors } = await store.remove(gewaehlt.map(a => a.id))
        meldung.value = { severity: errors.length ? 'warn' : 'success', texte: [`${deleted} gelöscht`, ...errors] }
        importApi.value?.redrawRows()
      } catch (e) {
        meldung.value = { severity: 'error', texte: [`Löschen fehlgeschlagen: ${fehlertext(e)}`] }
      } finally {
        speichern.value = false
      }
    },
  })
}

async function dateiGewaehlt(event: { files: File[] }): Promise<void> {
  const file = event.files[0]
  if (!file) return
  parsing.value = true
  meldung.value = null
  try {
    const rows = await parseTeilleistungsartenCsv(file)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    // Ohne aktuellen Katalog ließe sich nicht erkennen, was schon vorhanden ist
    await store.load()
    store.setRows(rows)
    auswahlImport.value = 0
  } catch (e) {
    meldung.value = { severity: 'error', texte: [fehlertext(e)] }
  } finally {
    fileKey.value++
    parsing.value = false
  }
}

async function senden(): Promise<void> {
  const gewaehlt = (importApi.value?.getSelectedRows() ?? []) as TeilleistungsartImportRow[]
  const ids = gewaehlt.length > 0 ? new Set(gewaehlt.map(r => r._id)) : undefined
  const { sent, failed } = await store.uploadAll(ids)
  meldung.value = { severity: failed ? 'warn' : 'success', texte: [`${sent} Teilleistungsarten angelegt${failed ? `, ${failed} fehlgeschlagen` : ''}`] }
  await laden()
}

function leeren(): void {
  store.clear()
  auswahlImport.value = 0
}

function zeileGeaendert(event: CellValueChangedEvent<TeilleistungsartImportRow>): void {
  if (!event.data) return
  store.updateRow(event.data._id, { [event.colDef.field as string]: String(event.newValue ?? '') })
  importApi.value?.redrawRows()
}

const getArtId = (params: GetRowIdParams<Teilleistungsart>) => String(params.data.id)
const getRowId = (params: GetRowIdParams<TeilleistungsartImportRow>) => params.data._id

const standardSpalte: ColDef = { sortable: true, filter: true, resizable: true, minWidth: 80 }

const katalogSpalten: ColDef<Teilleistungsart>[] = [
  { field: 'id', headerName: 'ID', width: 120, checkboxSelection: true, headerCheckboxSelection: true },
  { field: 'bezeichnung', headerName: 'Bezeichnung', flex: 1, minWidth: 220, editable: true, cellEditorParams: { maxLength: TEILLEISTUNGSART_MAX_LAENGE } },
  { field: 'sortierung', headerName: 'Sortierung', width: 140, editable: true, cellEditor: 'agNumberCellEditor' },
  { field: 'istSichtbar', headerName: 'Sichtbar', width: 120, editable: true, cellRenderer: 'agCheckboxCellRenderer', cellEditor: 'agCheckboxCellEditor' },
  { field: 'referenziertInAnderenTabellen', headerName: 'Verwendet', width: 130, valueFormatter: (p) => p.value ? 'ja' : 'nein' },
]

const importSpalten: ColDef<TeilleistungsartImportRow>[] = [
  { field: 'bezeichnung', headerName: 'Bezeichnung', flex: 1, minWidth: 220, editable: (p) => !p.data?._sent, checkboxSelection: true, headerCheckboxSelection: true },
  { field: 'sortierung', headerName: 'Sortierung', width: 140, editable: (p) => !p.data?._sent },
  { field: 'sichtbar', headerName: 'Sichtbar (J/N)', width: 150, editable: (p) => !p.data?._sent },
  {
    headerName: 'Importstatus', width: 180,
    tooltipValueGetter: (p) => p.data?._errors.join('; '),
    cellRenderer: (p: { data: TeilleistungsartImportRow }) => {
      if (p.data._sent) return '<span style="color:#22c55e">✔ Angelegt</span>'
      if (p.data._errors.length) return '<span style="color:#ef4444">✖ Fehler</span>'
      if (p.data._vorhanden) return '<span style="color:#94a3b8">⏭ Bereits vorhanden</span>'
      return '<span style="color:#f59e0b">● Bereit</span>'
    },
  },
]

const rowClassRules = {
  'row-sent':  (p: { data?: TeilleistungsartImportRow }) => !!p.data?._sent || !!p.data?._vorhanden,
  'row-error': (p: { data?: TeilleistungsartImportRow }) => !!p.data && p.data._errors.length > 0 && !p.data._sent,
}
</script>

<style scoped>
.katalog {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 0.5rem;
}

.leiste {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
}

h3 {
  margin: 0;
  font-size: 1.15rem;
}

.aktionen {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-left: auto;
}

.neu {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  font-size: 0.9rem;
}

.neu label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.neu :deep(.sortierung) {
  width: 6rem;
}

.katalog-tabelle,
.import-tabelle {
  height: 320px;
}
</style>
