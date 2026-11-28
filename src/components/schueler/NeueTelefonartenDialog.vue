<template>
  <Dialog
    :visible="true"
    modal
    header="Neue Telefonarten prüfen"
    :style="{ width: '760px' }"
    @update:visible="emit('cancel')"
  >
    <p class="intro">
      Diese Telefonarten aus der Datei stehen nicht im Katalog der Schule. Entscheiden Sie für jede einzeln.
      Prüfen Sie zuerst, ob eine vorhandene Telefonart passt, etwa bei Tippfehlern oder anderen Schreibweisen.
    </p>

    <div class="arten">
      <div v-for="art in neue" :key="art.schluessel" class="art">
        <div class="art-name">
          <strong>{{ art.bezeichnung }}</strong>
          <small>{{ art.anzahl }} {{ art.anzahl === 1 ? 'Zeile' : 'Zeilen' }}</small>
        </div>
        <div class="art-wahl">
          <Select
            v-model="auswahl[art.schluessel].typ"
            :options="typOptionen(art)"
            optionLabel="label"
            optionValue="value"
            optionDisabled="disabled"
            size="small"
          />
          <Select
            v-if="auswahl[art.schluessel].typ === 'zuordnen'"
            v-model="auswahl[art.schluessel].id"
            :options="optionen"
            optionLabel="label"
            optionValue="id"
            placeholder="Telefonart wählen"
            filter
            size="small"
          />
          <small v-if="zuLang(art)" class="zu-lang">
            Zum Anlegen zu lang: {{ art.bezeichnung.length }} von höchstens {{ TELEFONART_MAX_LAENGE }} Zeichen
          </small>
        </div>
      </div>
    </div>

    <template #footer>
      <Button label="Abbrechen" text severity="secondary" autofocus @click="emit('cancel')" />
      <Button label="Übernehmen" icon="pi pi-check" :disabled="!vollstaendig" @click="onConfirm" />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { reactive, computed } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import { TELEFONART_MAX_LAENGE, type NeueTelefonart, type TelefonartEntscheidung } from '@/models/SchuelerTelefon'

type Typ = 'ignorieren' | 'zuordnen' | 'anlegen'

const props = defineProps<{
  neue: NeueTelefonart[]
  optionen: { id: number; label: string }[]
  entscheidungen: Map<string, TelefonartEntscheidung>
}>()

const emit = defineEmits<{
  confirm: [entscheidungen: Map<string, TelefonartEntscheidung>]
  cancel: []
}>()

// Der Dialog wird bei jedem Öffnen neu erzeugt; frühere Entscheidungen werden vorbelegt
const auswahl = reactive<Record<string, { typ: Typ; id: number | null }>>(
  Object.fromEntries(props.neue.map(art => {
    const e = props.entscheidungen.get(art.schluessel)
    return [art.schluessel, { typ: e?.typ ?? 'ignorieren', id: e?.typ === 'zuordnen' ? e.id : null }]
  })),
)

const zuLang = (art: NeueTelefonart) => art.bezeichnung.length > TELEFONART_MAX_LAENGE

function typOptionen(art: NeueTelefonart): { label: string; value: Typ; disabled?: boolean }[] {
  return [
    { label: 'Nicht importieren',               value: 'ignorieren' },
    { label: 'Vorhandener Telefonart zuordnen', value: 'zuordnen', disabled: props.optionen.length === 0 },
    { label: 'Neu im Katalog anlegen',          value: 'anlegen',  disabled: zuLang(art) },
  ]
}

const vollstaendig = computed(() =>
  props.neue.every(art => auswahl[art.schluessel].typ !== 'zuordnen' || auswahl[art.schluessel].id !== null),
)

function onConfirm(): void {
  if (!vollstaendig.value) return
  const ergebnis = new Map<string, TelefonartEntscheidung>()
  for (const art of props.neue) {
    const { typ, id } = auswahl[art.schluessel]
    if (typ === 'anlegen') ergebnis.set(art.schluessel, { typ })
    else if (typ === 'zuordnen' && id !== null) ergebnis.set(art.schluessel, { typ, id })
  }
  emit('confirm', ergebnis)
}
</script>

<style scoped>
.intro {
  margin: 0 0 1rem;
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.arten {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.art {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 1rem;
  align-items: start;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--p-content-border-color);
}

.art-name {
  display: flex;
  flex-direction: column;
  overflow-wrap: anywhere;
}

.art-name small {
  color: var(--p-text-muted-color);
}

.art-wahl {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.zu-lang {
  color: var(--p-text-muted-color);
}
</style>
