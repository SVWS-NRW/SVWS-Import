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
      :sendenGesperrt="sendenGesperrt"
    >
      <template #meldungen>
        <Message v-if="sendenGesperrt" severity="warn" :closable="false">
          {{ sendenGesperrt }}
        </Message>
      </template>
      Abiturdaten für die Statistik, wenn das Abitur nicht im SVWS-Client berechnet wird: je Schüler die
      Prüfungsfächer, die Abiturnote und ob er zugelassen ist, bestanden hat oder zurückgetreten ist.
      Möglich ist eine CSV-Datei mit einer Zeile je Schüler (z.&nbsp;B. <strong>schueler-abitur.csv</strong>,
      Spalten <strong>ab1</strong> bis <strong>ab4</strong>, optional <strong>ab5</strong>) oder die beiden
      Delphi-Dateien <strong>SchuelerAbitur.dat</strong> und <strong>SchuelerAbiFaecher.dat</strong> – dann
      beide zusammen auswählen. Die Fächer werden über das Fachkürzel der Schule zugeordnet, ersatzweise über
      das Statistikkürzel. Die Abiturdaten werden dem letzten Lernabschnitt des Schülers zugeordnet (Q2.2 bzw.
      letztes Semester); dort wertet die Statistik sie im Herbst aus.
    </EintragImportTable>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import ConfirmDialog from 'primevue/confirmdialog'
import Message from 'primevue/message'
import EintragImportTable from '@/components/schueler/EintragImportTable.vue'
import { ABITUR_SPALTEN } from '@/components/schueler/importSpalten'
import { ABITURSTATISTIK_ENDPUNKT_VORHANDEN } from '@/services/svwsService'
import { useAbiturStore } from '@/stores/abitur'
import { parseAbiturDateien } from '@/utils/csvParser'

const router = useRouter()
const store = useAbiturStore()

const sendenGesperrt = ABITURSTATISTIK_ENDPUNKT_VORHANDEN
  ? undefined
  : 'Senden ist noch nicht möglich: Der SVWS-Server bietet noch keinen Endpunkt zum Speichern der Abiturdaten. Die Daten können bereits geladen und geprüft werden.'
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
