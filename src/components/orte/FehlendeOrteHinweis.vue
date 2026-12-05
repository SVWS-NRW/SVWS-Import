<template>
  <Message v-if="pruefung.ladeFehler.value" severity="warn" :closable="false">
    {{ pruefung.ladeFehler.value }}
    <Button label="Erneut prüfen" icon="pi pi-refresh" text size="small" :loading="pruefung.laedt.value" @click="pruefung.laden()" />
  </Message>

  <Message v-else-if="pruefung.fehlende.value.length > 0 || pruefung.unvollstaendig.value > 0" severity="warn" :closable="false">
    <div v-if="pruefung.fehlende.value.length > 0">
      {{ pruefung.fehlende.value.length }}
      {{ pruefung.fehlende.value.length === 1 ? 'Kombination' : 'Kombinationen' }} aus PLZ und Ort
      ({{ pruefung.zeilenMitFehlendemOrt.value }} {{ pruefung.zeilenMitFehlendemOrt.value === 1 ? 'Zeile' : 'Zeilen' }})
      {{ pruefung.fehlende.value.length === 1 ? 'steht' : 'stehen' }} nicht im Ortskatalog.
      {{ folgeHinweis }}
    </div>
    <div v-if="pruefung.unvollstaendig.value > 0">
      In {{ pruefung.unvollstaendig.value }} {{ pruefung.unvollstaendig.value === 1 ? 'Zeile fehlt' : 'Zeilen fehlt' }}
      PLZ oder Ort; der Ort kann dort nicht zugeordnet werden.
    </div>
    <div class="aktionen">
      <Button
        v-if="pruefung.fehlende.value.length > 0"
        label="Fehlende Orte prüfen"
        icon="pi pi-map-marker"
        size="small"
        severity="warn"
        @click="dialogOffen = true"
      />
      <Button label="Erneut prüfen" icon="pi pi-refresh" text size="small" :loading="pruefung.laedt.value" @click="pruefung.laden()" />
    </div>
  </Message>

  <Message v-if="ergebnis" :severity="ergebnis.fehler.length > 0 ? 'warn' : 'success'" :closable="true" @close="ergebnis = null">
    <span v-if="ergebnis.angelegt > 0">{{ ergebnis.angelegt }} {{ ergebnis.angelegt === 1 ? 'Ort' : 'Orte' }} im Katalog angelegt. </span>
    <span v-if="ergebnis.ersetzt > 0">In {{ ergebnis.ersetzt }} {{ ergebnis.ersetzt === 1 ? 'Zeile' : 'Zeilen' }} PLZ und Ort durch einen vorhandenen Ort ersetzt. </span>
    <span v-if="ergebnis.angelegt === 0 && ergebnis.ersetzt === 0 && ergebnis.fehler.length === 0">Keine Änderungen.</span>
    <ul v-if="ergebnis.fehler.length > 0" class="fehler">
      <li v-for="f in ergebnis.fehler" :key="f">{{ f }}</li>
    </ul>
  </Message>

  <FehlendeOrteDialog
    v-if="dialogOffen"
    :fehlende="pruefung.fehlende.value"
    :laeuft="pruefung.wirdAngewendet.value"
    :folgeHinweis="dialogFolgeHinweis"
    :ignorierenLabel="ignorierenLabel"
    @confirm="onConfirm"
    @cancel="dialogOffen = false"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import FehlendeOrteDialog from '@/components/orte/FehlendeOrteDialog.vue'
import type { FehlenderOrtEntscheidung } from '@/models/Orte'
import type { useFehlendeOrte, FehlendeOrteErgebnis } from '@/composables/useFehlendeOrte'

const props = withDefaults(defineProps<{
  pruefung: ReturnType<typeof useFehlendeOrte>
  /** Folge für die betroffenen Zeilen, in der Warnung */
  folgeHinweis?: string
  /** Dieselbe Folge im Dialog, bezogen auf eine Zeile */
  dialogFolgeHinweis?: string
  ignorierenLabel?: string
}>(), {
  folgeHinweis: 'Diese Personen werden ohne Wohnort gespeichert.',
  dialogFolgeHinweis: 'Ohne Eintrag im Katalog wird die Person ohne Wohnort gespeichert.',
  ignorierenLabel: 'Ohne Wohnort importieren',
})

const dialogOffen = ref(false)
const ergebnis = ref<FehlendeOrteErgebnis | null>(null)

async function onConfirm(entscheidungen: Map<string, FehlenderOrtEntscheidung>): Promise<void> {
  ergebnis.value = await props.pruefung.anwenden(entscheidungen)
  dialogOffen.value = false
}
</script>

<style scoped>
.aktionen {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.fehler {
  margin: 0.25rem 0 0;
  padding-left: 1.25rem;
}
</style>
