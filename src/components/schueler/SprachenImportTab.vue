<template>
  <div class="sprachen">
    <SelectButton
      v-model="ansicht"
      :options="ANSICHTEN"
      optionLabel="label"
      optionValue="value"
      :allowEmpty="false"
      size="small"
    />

    <!-- v-show: Auswahl und Meldungen bleiben beim Umschalten erhalten -->
    <div v-show="ansicht === 'belegungen'" class="ansicht">
      <EintragImportTable
        ref="belegungTabelle"
        :store="belegungStore"
        :spalten="BELEGUNG_SPALTEN"
        :parse="parseSprachbelegungCsv"
        :istFremdeDatei="async (file: File) => await erkenneSprachDatei(file) === 'pruefungen'"
        @fremdeDatei="leiteWeiter($event, 'pruefungen')"
      >
        <strong>Sprachenfolge:</strong> CSV-Datei (z.&nbsp;B. <strong>schueler-sprachenfolge.csv</strong>) oder
        <strong>SchuelerSprachenfolgen.dat</strong> mit Schüler, <strong>Sprache</strong> (Kürzel wie E, L, T)
        sowie Reihenfolge, Beginn und Ende der Belegung. Hierher gehören nur regulär belegte Sprachen.
        Aus Schild-Exporten passen nicht alle Einträge: Rot markierte Sprachen müssen geprüft werden.
        Leere Zellen ändern nichts.
      </EintragImportTable>
    </div>
    <div v-show="ansicht === 'pruefungen'" class="ansicht">
      <EintragImportTable
        ref="pruefungTabelle"
        :store="pruefungStore"
        :spalten="PRUEFUNG_SPALTEN"
        :parse="parseSprachpruefungCsv"
        :istFremdeDatei="async (file: File) => await erkenneSprachDatei(file) === 'belegungen'"
        @fremdeDatei="leiteWeiter($event, 'belegungen')"
      >
        <strong>Sprachprüfungen:</strong> CSV-Datei (z.&nbsp;B. <strong>schueler-sprachpruefungen.csv</strong>) mit
        Schüler, <strong>Sprache</strong> (Herkunftssprache wie TM, RM) und <strong>Prüfungsart</strong>
        (HSU = herkunftssprachlicher Unterricht, FSP = Feststellungsprüfung). Leere Zellen ändern nichts.
      </EintragImportTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import SelectButton from 'primevue/selectbutton'
import EintragImportTable from '@/components/schueler/EintragImportTable.vue'
import { BELEGUNG_SPALTEN, PRUEFUNG_SPALTEN } from '@/components/schueler/importSpalten'
import { useSprachbelegungenStore, useSprachpruefungenStore } from '@/stores/sprachen'
import { parseSprachbelegungCsv, parseSprachpruefungCsv, erkenneSprachDatei } from '@/utils/csvParser'

type Ansicht = 'belegungen' | 'pruefungen'

const ANSICHTEN = [
  { label: 'Sprachenfolge', value: 'belegungen' },
  { label: 'Sprachprüfungen (HSU, Feststellung)', value: 'pruefungen' },
]
const ansicht = ref<Ansicht>('belegungen')
const belegungTabelle = ref<InstanceType<typeof EintragImportTable> | null>(null)
const pruefungTabelle = ref<InstanceType<typeof EintragImportTable> | null>(null)
const belegungStore = useSprachbelegungenStore()
const pruefungStore = useSprachpruefungenStore()

/** Datei in der falschen Ansicht geladen → in der passenden einlesen */
async function leiteWeiter(file: File, ziel: Ansicht): Promise<void> {
  ansicht.value = ziel
  const [tabelle, inhalt, name] = ziel === 'pruefungen'
    ? [pruefungTabelle.value, 'Sprachprüfungen', 'Sprachprüfungen']
    : [belegungTabelle.value, 'die Sprachenfolge', 'Sprachenfolge']
  await tabelle?.ladeDatei(file, `„${file.name}“ enthält ${inhalt} und wurde deshalb in der Ansicht „${name}“ geladen.`)
}
</script>

<style scoped>
.sprachen {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  padding-top: 0.5rem;
  min-height: 0;
}

.ansicht {
  flex: 1;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
</style>
