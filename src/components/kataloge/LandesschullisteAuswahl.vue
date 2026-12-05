<template>
  <Button
    v-tooltip.top="'Schulen aus der Landesschulliste auswählen und in die Tabelle übernehmen'"
    label="Aus Landesschulliste"
    icon="pi pi-list-check"
    severity="secondary"
    outlined
    size="small"
    :disabled="store.uploading"
    @click="oeffnen"
  />

  <Dialog
    v-model:visible="sichtbar"
    modal
    header="Schulen aus der Landesschulliste"
    :style="{ width: '1100px', maxWidth: '95vw' }"
  >
    <Message v-if="ladeFehler" severity="error" :closable="false">{{ ladeFehler }}</Message>

    <div class="filterzeile">
      <IconField>
        <InputIcon class="pi pi-search" />
        <InputText v-model="suche" placeholder="Schulnummer, Name, PLZ oder Ort" size="small" class="suche" autofocus />
      </IconField>
      <span class="anzahl">
        {{ liste.length }} Schulen in der Liste<template v-if="ausgewaehlt > 0">, {{ ausgewaehlt }} ausgewählt</template>
      </span>
    </div>

    <ag-grid-vue
      :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'auswahl-tabelle']"
      :rowData="liste"
      :columnDefs="colDefs"
      :defaultColDef="defaultColDef"
      :quickFilterText="suche"
      :isRowSelectable="istWaehlbar"
      :getRowId="getRowId"
      :loading="laden"
      rowSelection="multiple"
      :suppressRowClickSelection="false"
      @grid-ready="onGridReady"
      @selection-changed="onSelectionChanged"
    />

    <p class="hinweis">
      Schulen, die schon in der Datenbank oder in der Importtabelle stehen, lassen sich nicht auswählen.
      Die übernommenen Zeilen können Sie vor dem Senden in der Tabelle ändern, z. B. um ein Kürzel zu vergeben.
    </p>

    <template #footer>
      <Button label="Abbrechen" severity="secondary" text @click="sichtbar = false" />
      <Button
        :label="ausgewaehlt > 0 ? `${ausgewaehlt} übernehmen` : 'Übernehmen'"
        icon="pi pi-check"
        :disabled="ausgewaehlt === 0"
        @click="uebernehmen"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { AgGridVue } from '@ag-grid-community/vue3'
import type { ColDef, GetRowIdParams, GridApi, GridReadyEvent, IRowNode } from '@ag-grid-community/core'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { landesschulName, type LandesschulEintrag } from '@/models/WeitereKataloge'
import { useKatalogImportStore, useKatalogKontextStore, useLandesschullisteStore } from '@/stores/weitereKataloge'
import { useLandesschulliste } from '@/composables/useLandesschulliste'
import { useDarkMode } from '@/composables/useDarkMode'
import { toAppError } from '@/services/errorService'

interface AuswahlZeile {
  schulnummer: string
  name: string
  schulform: string
  plz: string
  ort: string
  status: '' | 'Datenbank' | 'Tabelle'
  eintrag: LandesschulEintrag
}

const store = useKatalogImportStore('schulen')
const landesliste = useLandesschullisteStore()
const kontextStore = useKatalogKontextStore()
const { zeileAusLandesliste } = useLandesschulliste()
const { isDark } = useDarkMode()

const sichtbar = ref(false)
const laden = ref(false)
const ladeFehler = ref('')
const suche = ref('')
const ausgewaehlt = ref(0)
const gridApi = ref<GridApi<AuswahlZeile> | null>(null)

const liste = computed<AuswahlZeile[]>(() => {
  const inDatenbank = new Set(store.existing.map(e => ('schulnummerStatistik' in e ? (e.schulnummerStatistik ?? '').trim() : '')))
  const inTabelle = new Set(store.rows.map(r => (r.werte.schulnummer ?? '').trim()))
  const schulformen = kontextStore.kontext?.schulformen
  const gesehen = new Set<string>()
  return landesliste.eintraege.flatMap((sk): AuswahlZeile[] => {
    const nr = sk.SchulNr.trim()
    // Schulnummer dient als Zeilen-ID und darf nur einmal vorkommen
    if (gesehen.has(nr)) return []
    gesehen.add(nr)
    return [{
      schulnummer: nr,
      name: landesschulName(sk) || (sk.KurzBez ?? ''),
      schulform: (sk.SF && schulformen?.get(sk.SF.trim().toUpperCase())?.kuerzel) || (sk.SF ?? ''),
      plz: sk.PLZ ?? '',
      ort: sk.Ort ?? '',
      status: inDatenbank.has(nr) ? 'Datenbank' : inTabelle.has(nr) ? 'Tabelle' : '',
      eintrag: sk,
    }]
  })
})

const defaultColDef: ColDef = { sortable: true, filter: true, resizable: true }

const colDefs: ColDef<AuswahlZeile>[] = [
  {
    field: 'schulnummer',
    headerName: 'Schulnummer',
    width: 150,
    checkboxSelection: true,
    headerCheckboxSelection: true,
    headerCheckboxSelectionFilteredOnly: true,
  },
  { field: 'name', headerName: 'Name', flex: 1, minWidth: 260 },
  { field: 'schulform', headerName: 'Schulform', width: 110 },
  { field: 'plz', headerName: 'PLZ', width: 90 },
  { field: 'ort', headerName: 'Ort', width: 170 },
  {
    field: 'status',
    headerName: 'Vorhanden',
    width: 130,
    getQuickFilterText: () => '',
    valueFormatter: p => (p.value === 'Datenbank' ? 'in Datenbank' : p.value === 'Tabelle' ? 'in Tabelle' : ''),
  },
]

function getRowId(params: GetRowIdParams<AuswahlZeile>): string {
  return params.data.schulnummer
}

function onGridReady(params: GridReadyEvent<AuswahlZeile>): void {
  gridApi.value = params.api
}

function onSelectionChanged(): void {
  ausgewaehlt.value = gridApi.value?.getSelectedRows().length ?? 0
}

function istWaehlbar(node: IRowNode<AuswahlZeile>): boolean {
  return node.data?.status === ''
}

async function oeffnen(): Promise<void> {
  sichtbar.value = true
  ausgewaehlt.value = 0
  ladeFehler.value = ''
  if (landesliste.geladen && kontextStore.kontext) return
  laden.value = true
  try {
    await Promise.all([landesliste.laden(), kontextStore.laden()])
    if (landesliste.eintraege.length === 0) ladeFehler.value = 'Der SVWS-Server liefert keine Landesschulliste.'
  } catch (e) {
    ladeFehler.value = `Die Landesschulliste konnte nicht geladen werden: ${toAppError(e).messageUser}`
  } finally {
    laden.value = false
  }
}

function uebernehmen(): void {
  const auswahl = gridApi.value?.getSelectedRows() ?? []
  store.addRows(auswahl.map(z => zeileAusLandesliste(z.eintrag)))
  sichtbar.value = false
}
</script>

<style scoped>
.filterzeile {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.suche {
  width: 340px;
}

.anzahl {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

.auswahl-tabelle {
  height: 460px;
}

.hinweis {
  margin: 0.75rem 0 0;
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
}
</style>
