<template>
  <Dialog
    :visible="true"
    modal
    header="Neue Vermerkarten prüfen"
    :style="{ width: '760px' }"
    @update:visible="emit('cancel')"
  >
    <p class="intro">
      Diese Vermerkarten aus der Datei stehen nicht im Katalog der Schule. Entscheiden Sie für jede einzeln.
      Prüfen Sie zuerst, ob eine vorhandene Vermerkart passt, etwa bei Tippfehlern oder anderen Schreibweisen.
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
            placeholder="Vermerkart wählen"
            filter
            size="small"
          />
          <small v-if="zuLang(art)" class="zu-lang">
            Zum Anlegen zu lang: {{ art.bezeichnung.length }} von höchstens {{ VERMERKART_MAX_LAENGE }} Zeichen
          </small>
        </div>
      </div>
    </div>

    <div v-if="anzulegen.length > 0" class="datenschutz" role="alert">
      <h3><i class="pi pi-exclamation-triangle" /> Datenschutz: Bitte vor dem Anlegen prüfen</h3>
      <p>Sie legen folgende neue Vermerkarten an:</p>
      <ul>
        <li v-for="art in anzulegen" :key="art.schluessel"><strong>{{ art.bezeichnung }}</strong></li>
      </ul>
      <p>Damit speichert Ihre Schule eine neue Art von Informationen über Schülerinnen und Schüler.</p>
      <p>
        Fahren Sie nur fort, wenn Sie <strong>sicher</strong> sind, dass Ihre Schule diese Daten speichern darf.
        Maßgeblich sind insbesondere die DSGVO, §§&nbsp;120&nbsp;ff. SchulG&nbsp;NRW und die VO-DV&nbsp;I.
      </p>
      <p>
        <strong>Besonders geschützt</strong> sind unter anderem Angaben zur Gesundheit, zur Religion oder
        Weltanschauung, zur ethnischen Herkunft, zu politischen Meinungen und zum Sexualleben (Art.&nbsp;9&nbsp;DSGVO).
        Dafür gelten deutlich strengere Voraussetzungen.
      </p>
      <p>
        Wenn Sie unsicher sind, <strong>brechen Sie ab</strong> und fragen Sie Ihre Schulleitung oder die
        zuständigen Datenschutzbeauftragten.
      </p>
      <label class="bestaetigung">
        <Checkbox v-model="bestaetigt" binary />
        <span>Ich habe geprüft, dass diese Daten gespeichert werden dürfen.</span>
      </label>
    </div>

    <template #footer>
      <Button label="Abbrechen" text severity="secondary" autofocus @click="emit('cancel')" />
      <Button label="Übernehmen" icon="pi pi-check" :disabled="!vollstaendig" @click="onConfirm" />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { reactive, ref, computed, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Checkbox from 'primevue/checkbox'
import { VERMERKART_MAX_LAENGE, type NeueVermerkart, type VermerkartEntscheidung } from '@/models/SchuelerVermerk'

type Typ = 'ignorieren' | 'zuordnen' | 'anlegen'

const props = defineProps<{
  neue: NeueVermerkart[]
  optionen: { id: number; label: string }[]
  entscheidungen: Map<string, VermerkartEntscheidung>
}>()

const emit = defineEmits<{
  confirm: [entscheidungen: Map<string, VermerkartEntscheidung>]
  cancel: []
}>()

// Der Dialog wird bei jedem Öffnen neu erzeugt; frühere Entscheidungen werden vorbelegt
const auswahl = reactive<Record<string, { typ: Typ; id: number | null }>>(
  Object.fromEntries(props.neue.map(art => {
    const e = props.entscheidungen.get(art.schluessel)
    return [art.schluessel, { typ: e?.typ ?? 'ignorieren', id: e?.typ === 'zuordnen' ? e.id : null }]
  })),
)

const zuLang = (art: NeueVermerkart) => art.bezeichnung.length > VERMERKART_MAX_LAENGE

function typOptionen(art: NeueVermerkart): { label: string; value: Typ; disabled?: boolean }[] {
  return [
    { label: 'Nicht importieren',                value: 'ignorieren' },
    { label: 'Vorhandener Vermerkart zuordnen',  value: 'zuordnen', disabled: props.optionen.length === 0 },
    { label: 'Neu im Katalog anlegen',           value: 'anlegen',  disabled: zuLang(art) },
  ]
}

const anzulegen = computed(() => props.neue.filter(art => auswahl[art.schluessel].typ === 'anlegen'))

// Nie vorausgewählt und nur für genau die angezeigte Liste gültig
const bestaetigt = ref(false)
watch(() => anzulegen.value.map(a => a.schluessel).join('|'), () => { bestaetigt.value = false })

const vollstaendig = computed(() =>
  props.neue.every(art => auswahl[art.schluessel].typ !== 'zuordnen' || auswahl[art.schluessel].id !== null)
  && (anzulegen.value.length === 0 || bestaetigt.value),
)

function onConfirm(): void {
  if (!vollstaendig.value) return
  const ergebnis = new Map<string, VermerkartEntscheidung>()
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

/* Der Rahmen hebt den Hinweis deutlich ab; Textfarbe folgt dem Farbschema */
.datenschutz {
  margin-top: 1.25rem;
  padding: 0.25rem 1.25rem 1rem;
  border: 2px solid #dc2626;
  border-radius: 6px;
  background: rgb(220 38 38 / 10%);
  color: var(--p-text-color);
  font-size: 0.9rem;
  line-height: 1.45;
}

.datenschutz h3 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0.75rem 0;
  font-size: 1.1rem;
  color: #dc2626;
}

.datenschutz p,
.datenschutz ul {
  margin: 0.5rem 0;
}

.bestaetigung {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-top: 1rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
