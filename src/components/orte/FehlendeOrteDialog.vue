<template>
  <Dialog
    :visible="true"
    modal
    header="Fehlende Orte prüfen"
    :style="{ width: '820px' }"
    @update:visible="emit('cancel')"
  >
    <p class="intro">
      Diese Kombinationen aus PLZ und Ort stehen nicht im Ortskatalog. {{ folgeHinweis }}
      Prüfen Sie zuerst, ob ein vorhandener Ort passt, etwa bei Tippfehlern oder anderen Schreibweisen.
    </p>

    <div class="orte">
      <div v-for="f in fehlende" :key="f.schluessel" class="ort">
        <div class="ort-name">
          <strong>{{ f.plz }} {{ f.ort }}</strong>
          <small>{{ f.anzahl }} {{ f.anzahl === 1 ? 'Zeile' : 'Zeilen' }}</small>
          <small v-if="f.gleicherName" class="hinweis">
            Ähnlich geschrieben im Katalog: {{ f.gleicherName.plz }} {{ f.gleicherName.ortsname }}
          </small>
        </div>
        <div class="ort-wahl">
          <Select
            v-model="auswahl[f.schluessel].typ"
            :options="typOptionen(f)"
            optionLabel="label"
            optionValue="value"
            optionDisabled="disabled"
            size="small"
          />
          <Select
            v-if="auswahl[f.schluessel].typ === 'ersetzen'"
            v-model="auswahl[f.schluessel].ortId"
            :options="ortOptionen(f)"
            optionLabel="label"
            optionValue="id"
            placeholder="Ort wählen"
            filter
            size="small"
          />
          <div v-if="auswahl[f.schluessel].typ === 'anlegen'" class="kreis">
            <label :for="`kreis-${f.schluessel}`">Kreis (Kfz-Kennzeichen, optional)</label>
            <InputText
              :id="`kreis-${f.schluessel}`"
              v-model="auswahl[f.schluessel].kreis"
              maxlength="3"
              size="small"
              style="width: 5rem"
            />
          </div>
          <small v-if="f.nichtAnlegbar" class="hinweis">Kann nicht angelegt werden: {{ f.nichtAnlegbar }}</small>
        </div>
      </div>
    </div>

    <template #footer>
      <Button label="Abbrechen" text severity="secondary" autofocus @click="emit('cancel')" />
      <Button
        label="Übernehmen"
        icon="pi pi-check"
        :disabled="!vollstaendig || laeuft"
        :loading="laeuft"
        @click="onConfirm"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { reactive, computed } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import InputText from 'primevue/inputtext'
import type { FehlenderOrt, FehlenderOrtEntscheidung } from '@/models/Orte'

type Typ = FehlenderOrtEntscheidung['typ']

const props = withDefaults(defineProps<{
  fehlende: FehlenderOrt[]
  /** Während die Entscheidungen umgesetzt werden */
  laeuft?: boolean
  /** Was ohne Eintrag im Ortskatalog mit den Zeilen geschieht */
  folgeHinweis?: string
  /** Beschriftung der Auswahl, nichts zu ändern */
  ignorierenLabel?: string
}>(), {
  laeuft: false,
  folgeHinweis: 'Ohne Eintrag im Katalog wird die Person ohne Wohnort gespeichert.',
  ignorierenLabel: 'Ohne Wohnort importieren',
})

const emit = defineEmits<{
  confirm: [entscheidungen: Map<string, FehlenderOrtEntscheidung>]
  cancel: []
}>()

/** Vorbelegung: gleich geschriebener Ort → ersetzen, sonst anlegen, wenn möglich */
function vorbelegung(f: FehlenderOrt): { typ: Typ; ortId: number | null; kreis: string } {
  if (f.gleicherName) return { typ: 'ersetzen', ortId: f.gleicherName.id, kreis: f.kreisVorschlag }
  if (!f.nichtAnlegbar) return { typ: 'anlegen', ortId: null, kreis: f.kreisVorschlag }
  return { typ: 'ignorieren', ortId: null, kreis: f.kreisVorschlag }
}

const auswahl = reactive<Record<string, { typ: Typ; ortId: number | null; kreis: string }>>(
  Object.fromEntries(props.fehlende.map(f => [f.schluessel, vorbelegung(f)])),
)

function typOptionen(f: FehlenderOrt): { label: string; value: Typ; disabled?: boolean }[] {
  return [
    { label: 'Im Ortskatalog anlegen',          value: 'anlegen',    disabled: !!f.nichtAnlegbar },
    { label: 'Vorhandenen Ort verwenden',       value: 'ersetzen',   disabled: f.vorschlaege.length === 0 },
    { label: props.ignorierenLabel,             value: 'ignorieren' },
  ]
}

function ortOptionen(f: FehlenderOrt): { id: number; label: string }[] {
  return f.vorschlaege.map(o => ({ id: o.id, label: `${o.plz ?? ''} ${o.ortsname ?? ''}`.trim() }))
}

const vollstaendig = computed(() =>
  props.fehlende.every(f => auswahl[f.schluessel].typ !== 'ersetzen' || auswahl[f.schluessel].ortId !== null),
)

function onConfirm(): void {
  if (!vollstaendig.value) return
  const ergebnis = new Map<string, FehlenderOrtEntscheidung>()
  for (const f of props.fehlende) {
    const { typ, ortId, kreis } = auswahl[f.schluessel]
    if (typ === 'anlegen') {
      ergebnis.set(f.schluessel, { typ, kreis: kreis.trim() })
    } else if (typ === 'ersetzen') {
      const ort = f.vorschlaege.find(o => o.id === ortId)
      if (ort) ergebnis.set(f.schluessel, { typ, ort })
    } else {
      ergebnis.set(f.schluessel, { typ })
    }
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

.orte {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.ort {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 1rem;
  align-items: start;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--p-content-border-color);
}

.ort-name,
.ort-wahl {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  overflow-wrap: anywhere;
}

.ort-name small,
.hinweis {
  color: var(--p-text-muted-color);
}

.kreis {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
}
</style>
