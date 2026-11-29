<template>
  <div class="betriebe">
    <EintragImportTable ref="tabelle" :store="store" :spalten="SCHUELER_BETRIEB_SPALTEN" :parse="parseSchuelerBetriebeCsv">
      <template #meldungen>
        <Message v-if="neue.length > 0" severity="warn" :closable="false" class="hinweis">
          <div class="neue-betriebe">
            <span>
              {{ neue.length === 1 ? '1 Betrieb lässt' : `${neue.length} Betriebe lassen` }}
              sich nicht eindeutig im Katalog zuordnen.
              <template v-if="offene > 0">
                Zeilen zu {{ offene === 1 ? 'einem noch nicht entschiedenen Betrieb' : `${offene} noch nicht entschiedenen Betrieben` }}
                werden nicht importiert.
              </template>
              <template v-else>Alle sind zugeordnet oder zum Anlegen vorgemerkt.</template>
            </span>
            <Button label="Prüfen" icon="pi pi-search" size="small" severity="warn" :disabled="store.uploading" @click="dialogOffen = true" />
          </div>
        </Message>
        <Message v-if="angelegteBetriebe > 0" severity="info" :closable="true" @close="angelegteBetriebe = 0">
          {{ angelegteBetriebe }} Betrieb(e) neu im Katalog angelegt
        </Message>
      </template>

      CSV-Datei (z.&nbsp;B. <strong>schueler-betriebe.csv</strong>) mit Schüler und <strong>Betrieb</strong>
      (oder <strong>idBetrieb</strong>). <strong>Straße</strong>, <strong>Hausnummer</strong>,
      <strong>PLZ</strong>, <strong>Ort</strong> und <strong>Telefon</strong> des Betriebs helfen, ihn bei anderer
      Schreibweise zu finden, und werden beim Anlegen übernommen. Über Betriebe, die nicht eindeutig im Katalog
      stehen, entscheiden Sie vor dem Senden. Leere Zellen ändern nichts.
    </EintragImportTable>

    <NeueBetriebeDialog
      v-if="dialogOffen && betriebKataloge"
      :neue="neue"
      :betriebe="betriebListe"
      :kataloge="betriebKataloge"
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
import NeueBetriebeDialog from '@/components/schueler/NeueBetriebeDialog.vue'
import { SCHUELER_BETRIEB_SPALTEN } from '@/components/schueler/importSpalten'
import {
  useSchuelerBetriebeStore,
  neueBetriebe,
  betriebEntscheidungen,
  setBetriebEntscheidungen,
  betriebKataloge,
  betriebListe,
  angelegteBetriebe,
} from '@/stores/schuelerBetriebe'
import type { SchuelerBetriebImportRow, BetriebEntscheidung } from '@/models/SchuelerBetrieb'
import { parseSchuelerBetriebeCsv } from '@/utils/csvParser'

const store = useSchuelerBetriebeStore()
const tabelle = ref<InstanceType<typeof EintragImportTable> | null>(null)
const dialogOffen = ref(false)

const zeilen = computed(() => store.rows as SchuelerBetriebImportRow[])
const neue = computed(() => neueBetriebe(zeilen.value))
const entscheidungen = computed(() => betriebEntscheidungen(zeilen.value))
const offene = computed(() => neue.value.filter(n => !entscheidungen.value.has(n.schluessel)).length)

function onEntschieden(neu: Map<string, BetriebEntscheidung>): void {
  dialogOffen.value = false
  setBetriebEntscheidungen(neu)
  tabelle.value?.neuZeichnen()
}
</script>

<style scoped>
.betriebe {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.hinweis {
  font-size: 0.82rem;
}

.neue-betriebe {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
