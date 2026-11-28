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
      <SprachenImportTable :store="belegungStore" :spalten="BELEGUNG_SPALTEN" :parse="parseSprachbelegungCsv">
        <strong>Sprachenfolge:</strong> CSV-Datei (z.&nbsp;B. <strong>schueler-sprachenfolge.csv</strong>) oder
        <strong>SchuelerSprachenfolgen.dat</strong> mit Schüler, <strong>Sprache</strong> (Kürzel wie E, L, T)
        sowie Reihenfolge, Beginn und Ende der Belegung. Hierher gehören nur regulär belegte Sprachen.
        Aus Schild-Exporten passen nicht alle Einträge: Rot markierte Sprachen müssen geprüft werden.
        Leere Zellen ändern nichts.
      </SprachenImportTable>
    </div>
    <div v-show="ansicht === 'pruefungen'" class="ansicht">
      <SprachenImportTable :store="pruefungStore" :spalten="PRUEFUNG_SPALTEN" :parse="parseSprachpruefungCsv">
        <strong>Sprachprüfungen:</strong> CSV-Datei (z.&nbsp;B. <strong>schueler-sprachpruefungen.csv</strong>) mit
        Schüler, <strong>Sprache</strong> (Herkunftssprache wie TM, RM) und <strong>Prüfungsart</strong>
        (HSU = herkunftssprachlicher Unterricht, FSP = Feststellungsprüfung). Leere Zellen ändern nichts.
      </SprachenImportTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import SelectButton from 'primevue/selectbutton'
import SprachenImportTable from '@/components/schueler/SprachenImportTable.vue'
import { BELEGUNG_SPALTEN, PRUEFUNG_SPALTEN } from '@/components/schueler/sprachSpalten'
import { useSprachbelegungenStore, useSprachpruefungenStore } from '@/stores/sprachen'
import { parseSprachbelegungCsv, parseSprachpruefungCsv } from '@/utils/csvParser'

const ANSICHTEN = [
  { label: 'Sprachenfolge', value: 'belegungen' },
  { label: 'Sprachprüfungen (HSU, Feststellung)', value: 'pruefungen' },
]
const ansicht = ref('belegungen')
const belegungStore = useSprachbelegungenStore()
const pruefungStore = useSprachpruefungenStore()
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
