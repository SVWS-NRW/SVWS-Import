<template>
  <div class="kaoa">
    <EintragImportTable :store="store" :spalten="KAOA_SPALTEN" :parse="parseKAoACsv">
      CSV-Datei (z.&nbsp;B. <strong>schueler-kaoa.csv</strong>) mit Schüler, <strong>Schuljahr</strong>,
      <strong>Abschnitt</strong> und <strong>Zusatzmerkmal</strong> (z.&nbsp;B. SBO&nbsp;10.7.8). Merkmal und
      Kategorie ergeben sich daraus, der Jahrgang aus dem Lernabschnitt des Schülers. Je nach Zusatzmerkmal ist
      zusätzlich <strong>Anschlussoption</strong>, <strong>Berufsfeld</strong> oder <strong>Ebene4</strong> nötig
      bzw. eine <strong>Bemerkung</strong> möglich.
    </EintragImportTable>
  </div>
</template>

<script setup lang="ts">
import EintragImportTable from '@/components/schueler/EintragImportTable.vue'
import { KAOA_SPALTEN } from '@/components/schueler/importSpalten'
import { useKAoAStore } from '@/stores/kaoa'
import { parseKAoACsv } from '@/utils/csvParser'

const store = useKAoAStore()
</script>

<style scoped>
.kaoa {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
</style>
