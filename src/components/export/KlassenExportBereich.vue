<template>
  <div class="bereich">
    <p class="hinweis">
      Exportiert die Klassentabelle der gewählten Schuljahresabschnitte in <strong>eine</strong> Datei. Jede Zeile ist eine
      Klasse; die Spalten <em>Schuljahr</em> und <em>Abschnitt</em> sagen, zu welchem Abschnitt sie gehört. Die Spalten
      passen zum Klassen-Import.
    </p>

    <div class="abschnitt-kopf">
      <h3>
        Schuljahresabschnitte
        <span class="anzahl">{{ auswahl.length }} von {{ zeilen.length }} ausgewählt</span>
      </h3>
      <div class="auswahl-aktionen">
        <Button label="Alle" size="small" severity="secondary" text @click="auswahl = zeilen.map(z => z.id)" />
        <Button label="Keine" size="small" severity="secondary" text @click="auswahl = []" />
      </div>
    </div>
    <DataTable
      v-model:selection="auswahlZeilen"
      :value="zeilen"
      dataKey="id"
      size="small"
      scrollable
      scrollHeight="20rem"
    >
      <Column selectionMode="multiple" style="width: 3rem; flex: none" />
      <Column field="schuljahr" header="Schuljahr" />
      <Column field="halbjahr" header="Abschnitt" />
      <Column header="">
        <template #body="{ data }">
          <span v-if="data.aktuell" class="anzahl">aktuell</span>
        </template>
      </Column>
      <template #empty>Keine Schuljahresabschnitte geladen.</template>
    </DataTable>

    <div class="abschnitt-kopf"><h3>Format</h3></div>
    <div class="format-zeile">
      <label class="feld">
        <RadioButton v-model="format" inputId="kl-csv" value="csv" />
        <i class="pi pi-file" /><span>CSV</span>
      </label>
      <label class="feld">
        <RadioButton v-model="format" inputId="kl-json" value="json" />
        <i class="pi pi-code" /><span>JSON</span>
      </label>
    </div>

    <div class="aktionen">
      <Button
        :label="auswahl.length === 1 ? 'Klassen von 1 Abschnitt exportieren' : `Klassen von ${auswahl.length} Abschnitten exportieren`"
        icon="pi pi-download"
        size="small"
        :loading="laedt"
        :disabled="auswahl.length === 0"
        @click="exportiere"
      />
      <template v-if="laedt">
        <span class="fortschritt">Lade Abschnitt {{ erledigt + 1 }} von {{ gesamt }}…</span>
        <ProgressBar :value="prozent" style="height: 6px; flex: 1" />
      </template>
    </div>

    <Message v-if="erfolg" severity="success" :closable="true" @close="erfolg = ''">{{ erfolg }}</Message>
    <Message v-if="fehler.length > 0" severity="error" :closable="true" @close="fehler = []">
      <ul class="meldungen">
        <li v-for="f in fehler" :key="f">{{ f }}</li>
      </ul>
    </Message>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import RadioButton from 'primevue/radiobutton'
import { schuljahrLabel, vergleicheAbschnitte } from '@/models/Schule'
import { KLASSEN_EXPORT_SPALTEN, klassenExportDateiTeil } from '@/models/KlassenExport'
import type { ExportFormat } from '@/models/ExportMaske'
import { ladeKlassenExport } from '@/services/klassenExportService'
import { toAppError } from '@/services/errorService'
import { useSchuleStore } from '@/stores/schule'
import { exportAsCsv, exportAsJson } from '@/utils/exportUtils'

const schuleStore = useSchuleStore()

// Neueste Abschnitte oben
const zeilen = computed(() => [...schuleStore.abschnitte].sort((a, b) => vergleicheAbschnitte(b, a)).map(a => ({
  id: a.id,
  schuljahr: schuljahrLabel(a.schuljahr),
  halbjahr: `${a.abschnitt}. Halbjahr`,
  aktuell: a.id === schuleStore.aktuellerAbschnittId,
})))
const auswahl = ref<number[]>(schuleStore.aktuellerAbschnittId !== null ? [schuleStore.aktuellerAbschnittId] : [])
const auswahlZeilen = computed({
  get: () => zeilen.value.filter(z => auswahl.value.includes(z.id)),
  set: (rows: { id: number }[]) => { auswahl.value = rows.map(r => r.id) },
})
const format = ref<ExportFormat>('csv')

const laedt = ref(false)
const erledigt = ref(0)
const gesamt = ref(0)
const erfolg = ref('')
const fehler = ref<string[]>([])

const prozent = computed(() => (gesamt.value ? Math.round((erledigt.value / gesamt.value) * 100) : 0))

if (!schuleStore.loaded) {
  schuleStore.fetch().then(() => {
    if (auswahl.value.length === 0 && schuleStore.aktuellerAbschnittId !== null) auswahl.value = [schuleStore.aktuellerAbschnittId]
  })
}

const meldung = (e: unknown) => (e instanceof Error && !('response' in e) ? e.message : toAppError(e).messageUser)

async function exportiere(): Promise<void> {
  const abschnitte = auswahl.value.flatMap(id => schuleStore.abschnittForId(id) ?? [])
  if (abschnitte.length === 0) return
  erfolg.value = ''
  fehler.value = []
  laedt.value = true
  erledigt.value = 0
  gesamt.value = abschnitte.length
  try {
    const ergebnis = await ladeKlassenExport(abschnitte, meldung, (fertig, alle) => {
      erledigt.value = fertig
      gesamt.value = alle
    })
    fehler.value = ergebnis.fehler
    if (ergebnis.zeilen.length === 0) {
      if (ergebnis.fehler.length === 0) fehler.value = ['Die gewählten Abschnitte enthalten keine Klassen.']
      return
    }
    const felder = KLASSEN_EXPORT_SPALTEN.map(s => s.key)
    const name = `klassen_export_${klassenExportDateiTeil(abschnitte)}_${new Date().toISOString().slice(0, 10)}.${format.value}`
    if (format.value === 'csv') exportAsCsv(ergebnis.zeilen, felder, name)
    else exportAsJson(ergebnis.zeilen, felder, name)
    erfolg.value = `${ergebnis.zeilen.length} Klassen aus ${abschnitte.length === 1 ? '1 Abschnitt' : `${abschnitte.length} Abschnitten`} exportiert.`
  } catch (e) {
    fehler.value.push(meldung(e))
  } finally {
    laedt.value = false
  }
}
</script>

<style scoped>
.bereich {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.hinweis {
  margin: 0;
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.abschnitt-kopf {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.abschnitt-kopf h3 {
  margin: 0.5rem 0 0;
  font-size: 1rem;
}

.anzahl {
  margin-left: 0.5rem;
  font-size: 0.8rem;
  font-weight: normal;
  color: var(--p-text-muted-color);
}

.format-zeile {
  display: flex;
  gap: 1.5rem;
}

.feld {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.aktionen {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.fortschritt {
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
}

.meldungen {
  margin: 0;
  padding-left: 1.1rem;
}
</style>
