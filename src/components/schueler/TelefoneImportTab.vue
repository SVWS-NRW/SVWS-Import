<template>
  <div class="telefone">
    <EintragImportTable ref="tabelle" :store="store" :spalten="TELEFON_SPALTEN" :parse="parseTelefonCsv">
      <template #meldungen>
        <Message v-if="neue.length > 0" severity="warn" :closable="false" class="hinweis">
          <div class="neue-arten">
            <span>
              {{ neue.length === 1 ? '1 Telefonart steht' : `${neue.length} Telefonarten stehen` }}
              nicht im Katalog der Schule.
              <template v-if="offeneArten > 0">
                Zeilen mit {{ offeneArten === 1 ? 'einer noch nicht freigegebenen Telefonart' : `${offeneArten} noch nicht freigegebenen Telefonarten` }}
                werden nicht importiert.
              </template>
              <template v-else>Alle sind zugeordnet oder zum Anlegen vorgemerkt.</template>
            </span>
            <Button label="Prüfen" icon="pi pi-search" size="small" severity="warn" :disabled="store.uploading" @click="dialogOffen = true" />
          </div>
        </Message>
        <Message v-if="angelegteTelefonarten > 0" severity="info" :closable="true" @close="angelegteTelefonarten = 0">
          {{ angelegteTelefonarten }} Telefonart(en) neu im Katalog angelegt
        </Message>
      </template>

      CSV-Datei (z.&nbsp;B. <strong>schueler-telefonnummern.csv</strong>) oder
      <strong>SchuelerTelefonnummern.dat</strong> mit Schüler, <strong>Telefonart</strong> (oder
      <strong>idTelefonart</strong>) und <strong>Telefonnummer</strong>, optional <strong>Bemerkung</strong>,
      <strong>Gesperrt</strong> (J/N) und <strong>Sortierung</strong>. Über unbekannte Telefonarten entscheiden Sie
      vor dem Senden. Leere Zellen ändern nichts.
    </EintragImportTable>

    <NeueTelefonartenDialog
      v-if="dialogOffen"
      :neue="neue"
      :optionen="telefonartOptionen"
      :entscheidungen="entscheidungen"
      @confirm="onEntschieden"
      @cancel="dialogOffen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import EintragImportTable from '@/components/schueler/EintragImportTable.vue'
import NeueTelefonartenDialog from '@/components/schueler/NeueTelefonartenDialog.vue'
import { TELEFON_SPALTEN } from '@/components/schueler/importSpalten'
import {
  useTelefoneStore,
  neueTelefonarten,
  telefonartEntscheidungen,
  setTelefonartEntscheidungen,
  telefonartOptionen,
  angelegteTelefonarten,
} from '@/stores/telefone'
import type { SchuelerTelefonImportRow, TelefonartEntscheidung } from '@/models/SchuelerTelefon'
import { parseTelefonCsv } from '@/utils/csvParser'

const store = useTelefoneStore()
const tabelle = ref<InstanceType<typeof EintragImportTable> | null>(null)
const dialogOffen = ref(false)

const zeilen = computed(() => store.rows as SchuelerTelefonImportRow[])
const neue = computed(() => neueTelefonarten(zeilen.value))
const entscheidungen = computed(() => telefonartEntscheidungen(zeilen.value))
const offeneArten = computed(() => neue.value.filter(n => !entscheidungen.value.has(n.schluessel)).length)

function onEntschieden(neu: Map<string, TelefonartEntscheidung>): void {
  dialogOffen.value = false
  setTelefonartEntscheidungen(neu)
  tabelle.value?.neuZeichnen()
}
</script>

<style scoped>
.telefone {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.hinweis {
  font-size: 0.82rem;
}

.neue-arten {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
