<template>
  <div class="abitur-view">
    <div class="view-header">
      <Button
        icon="pi pi-arrow-left"
        text
        rounded
        @click="router.push({ name: 'import' })"
        aria-label="Zurück"
      />
      <h2>Abiturdaten</h2>
    </div>

    <EintragImportTable
      :store="store"
      :spalten="ABITUR_SPALTEN"
      :parse="(file: File) => parseAbiturDateien([file])"
      :parseDateien="parseAbiturDateien"
    >
      <template #meldungen>
        <Message v-if="abweichungen" severity="warn" :closable="false">
          Bei {{ abweichungen }} {{ abweichungen === 1 ? 'Schüler liegen' : 'Schülern liegen' }} die vorhandenen
          Abiturdaten in einem anderen Abschnitt als dem letzten, z.&nbsp;B. nach einer Wiederholung. Beim
          Überschreiben bleibt dieser Abschnitt erhalten, siehe Spalte <strong>Abiturabschnitt</strong>.
        </Message>
      </template>
      Abiturdaten, wenn das Abitur nicht im SVWS-Client berechnet wird. Drei Formate sind möglich:
      <ul>
        <li>
          <strong>Eine Zeile je Schüler</strong> (<strong>schueler-abitur.csv</strong>): Spalten
          <strong>ab1</strong> bis <strong>ab4</strong>, optional <strong>ab5</strong>, Note und Status. Das
          genügt für die Statistik.
        </li>
        <li>
          <strong>Eine Zeile je Schüler und Fach</strong> (<strong>schueler-abitur-faecher.csv</strong>): Spalten
          <strong>fach</strong> und <strong>abiturfach</strong>, dazu Halbjahresnoten, Prüfungsergebnisse und die
          Ergebnisse beider Blöcke.
        </li>
        <li>
          Die Delphi-Dateien <strong>SchuelerAbitur.dat</strong> und <strong>SchuelerAbiFaecher.dat</strong> –
          beide zusammen auswählen.
        </li>
      </ul>
      Die Fächer werden über das Fachkürzel der Schule zugeordnet, ersatzweise über das Statistikkürzel. Die
      Abiturdaten werden dem letzten Lernabschnitt des Schülers in einem 2. Halbjahr zugeordnet (am
      Weiterbildungskolleg dem letzten Semester).
    </EintragImportTable>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import ConfirmDialog from 'primevue/confirmdialog'
import Message from 'primevue/message'
import EintragImportTable from '@/components/schueler/EintragImportTable.vue'
import { ABITUR_SPALTEN } from '@/components/schueler/importSpalten'
import { useAbiturStore } from '@/stores/abitur'
import { parseAbiturDateien } from '@/utils/csvParser'

const router = useRouter()
const store = useAbiturStore()
const abweichungen = computed(() => store.rows.filter(r => r._abschnittAbweichung && !r._sent).length)
</script>

<style scoped>
.abitur-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0.75rem 1.5rem;
}

.view-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

h2 {
  margin: 0;
  font-size: 1.6rem;
}
</style>
