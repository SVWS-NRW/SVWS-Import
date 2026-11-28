<template>
  <div class="table-view">
    <div class="table-header">
      <div class="header-left">
        <Button
          icon="pi pi-arrow-left"
          text
          rounded
          @click="router.push({ name: 'import' })"
          aria-label="Zurück"
        />
        <h2>Schuljahresabschnitte</h2>
      </div>
      <div class="header-actions">
        <Button
          v-tooltip.top="'Abschnitte aus Datenbank laden'"
          icon="pi pi-refresh"
          severity="secondary"
          size="small"
          text
          :loading="loading"
          @click="refresh"
        />
      </div>
    </div>

    <Message v-if="successMessage" severity="success" :closable="true" @close="successMessage = ''">
      {{ successMessage }}
    </Message>

    <Message v-if="errorMessage" severity="error" :closable="true" @close="errorMessage = ''">
      {{ errorMessage }}
    </Message>

    <div class="content-grid">
      <section class="panel">
        <h3>Vorhandene Abschnitte</h3>
        <DataTable :value="sortedAbschnitte" stripedRows size="small" class="data-table">
          <Column field="id" header="ID" style="width: 90px" />
          <Column header="Schuljahr">
            <template #body="{ data }">
              {{ schuljahrLabel(data.schuljahr) }}
            </template>
          </Column>
          <Column field="abschnitt" header="Abschnitt" style="width: 120px">
            <template #body="{ data }">
              {{ data.abschnitt }}. Halbjahr
            </template>
          </Column>
          <Column header="Status" style="width: 140px">
            <template #body="{ data }">
              <Tag v-if="data.id === schuleStore.aktuellerAbschnittId" severity="success" value="Aktuell" />
              <Tag v-else severity="secondary" value="Vorhanden" />
            </template>
          </Column>
        </DataTable>
      </section>

      <section class="panel create-panel">
        <h3>Neue Abschnitte anlegen</h3>
        <Message v-if="serverZuAlt" severity="warn" :closable="false">
          Das Anlegen von Schuljahresabschnitten wird erst ab SVWS-Server 1.6 unterstützt
          (verbunden: {{ serverVersion }}).
        </Message>
        <p class="panel-hint">
          Der SVWS-Server ergänzt Abschnitte lückenlos vor dem ersten oder nach dem letzten vorhandenen.
          Angelegte Abschnitte können nicht wieder gelöscht werden.
        </p>

        <div class="form-grid">
          <div class="field">
            <label for="richtung">Position</label>
            <Select
              id="richtung"
              v-model="richtung"
              :options="richtungOptions"
              optionLabel="label"
              optionValue="value"
              :disabled="gesperrt"
              size="small"
              class="w-full"
            />
          </div>

          <div class="field">
            <label for="anzahl">Anzahl Abschnitte</label>
            <InputNumber
              inputId="anzahl"
              v-model="anzahl"
              :min="1"
              :max="Math.max(maxAnzahl, 1)"
              showButtons
              :disabled="gesperrt || maxAnzahl === 0"
              size="small"
              inputClass="w-full"
              @input="onAnzahlInput"
            />
            <small>{{ previewLabel }}</small>
          </div>
        </div>

        <Message v-if="!gesperrt && maxAnzahl === 0" severity="info" :closable="false">
          Es sind bereits {{ MAX_ABSCHNITTE_NACH_AKTUELLEM }} Abschnitte nach dem aktuellen vorhanden.
          Weitere lässt der SVWS-Server nicht zu.
        </Message>

        <Button
          label="Anlegen"
          icon="pi pi-plus"
          size="small"
          :loading="creating"
          :disabled="gesperrt || vorschau.length === 0"
          @click="confirmCreate"
        />
      </section>
    </div>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import ConfirmDialog from 'primevue/confirmdialog'
import { useConfirm } from 'primevue/useconfirm'
import { useSchuleStore } from '@/stores/schule'
import { createSchuljahresabschnitt, fetchServerVersion } from '@/services/svwsService'
import {
  type AbschnittRichtung,
  MAX_ABSCHNITTE_NACH_AKTUELLEM,
  abschnittLabel,
  schuljahrLabel,
  vergleicheAbschnitte,
  vorschauNeueAbschnitte,
} from '@/models/Schule'

/** Obergrenze je Durchgang beim Anlegen vergangener Abschnitte */
const MAX_ANZAHL_VOR_ERSTEM = 40

const router = useRouter()
const schuleStore = useSchuleStore()
const confirm = useConfirm()

const loading = ref(false)
const creating = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// null = noch nicht abgefragt, '' = nicht ermittelbar (dann entscheidet der Server beim Anlegen)
const serverVersion = ref<string | null>(null)
const serverZuAlt = computed(() => {
  const treffer = /^(\d+)\.(\d+)/.exec(serverVersion.value ?? '')
  if (!treffer) return false
  const [major, minor] = [Number(treffer[1]), Number(treffer[2])]
  return major < 1 || (major === 1 && minor < 6)
})
const gesperrt = computed(() =>
  serverVersion.value === null || serverZuAlt.value || loading.value || creating.value,
)

const richtung = ref<AbschnittRichtung>('nach-letztem')
const anzahl = ref<number | null>(1)

const richtungOptions: { label: string; value: AbschnittRichtung }[] = [
  { label: 'Nach dem letzten Abschnitt', value: 'nach-letztem' },
  { label: 'Vor dem ersten Abschnitt (Vergangenheit)', value: 'vor-erstem' },
]

const sortedAbschnitte = computed(() =>
  [...schuleStore.abschnitte].sort((a, b) => vergleicheAbschnitte(b, a)),
)

const maxAnzahl = computed(() => {
  if (richtung.value === 'vor-erstem') return MAX_ANZAHL_VOR_ERSTEM
  const aktuell = schuleStore.abschnittForId(schuleStore.aktuellerAbschnittId ?? -1)
  if (!aktuell) return MAX_ABSCHNITTE_NACH_AKTUELLEM
  const vorhanden = schuleStore.abschnitte.filter(a => vergleicheAbschnitte(a, aktuell) > 0).length
  return Math.max(MAX_ABSCHNITTE_NACH_AKTUELLEM - vorhanden, 0)
})

const vorschau = computed(() =>
  vorschauNeueAbschnitte(
    schuleStore.abschnitte,
    richtung.value,
    Math.min(Math.max(anzahl.value ?? 0, 0), maxAnzahl.value),
  ),
)

const previewLabel = computed(() => {
  if (vorschau.value.length === 0) return ''
  const chronologisch = richtung.value === 'vor-erstem' ? [...vorschau.value].reverse() : vorschau.value
  const erster = abschnittLabel(chronologisch[0])
  return chronologisch.length === 1
    ? `Neu: ${erster}`
    : `Neu: ${erster} bis ${abschnittLabel(chronologisch[chronologisch.length - 1])}`
})

watch(richtung, () => { anzahl.value = 1 })

/** InputNumber aktualisiert v-model erst beim Verlassen des Feldes – Vorschau sofort nachziehen */
function onAnzahlInput(event: { value: string | number | undefined }): void {
  anzahl.value = typeof event.value === 'number' ? event.value : null
}

async function loadAbschnitte(): Promise<void> {
  loading.value = true
  try {
    await schuleStore.fetch()
    if (!schuleStore.loaded) errorMessage.value = 'Abschnitte konnten nicht geladen werden.'
  } finally {
    loading.value = false
  }
}

function refresh(): void {
  errorMessage.value = ''
  void loadAbschnitte()
}

function confirmCreate(): void {
  const richtungGewaehlt = richtung.value
  const menge = vorschau.value.length
  confirm.require({
    header: 'Schuljahresabschnitte anlegen',
    message: `${previewLabel.value}. ${menge === 1 ? 'Der Abschnitt kann' : `Die ${menge} Abschnitte können`} nicht wieder gelöscht werden. Jetzt anlegen?`,
    icon: 'pi pi-exclamation-triangle',
    rejectProps: { label: 'Abbrechen', severity: 'secondary', text: true },
    acceptProps: { label: 'Anlegen' },
    accept: () => { void handleCreate(richtungGewaehlt, menge) },
  })
}

async function handleCreate(richtungGewaehlt: AbschnittRichtung, menge: number): Promise<void> {
  successMessage.value = ''
  errorMessage.value = ''
  creating.value = true

  const angelegt: string[] = []
  try {
    // Der Server legt je Aufruf genau einen Abschnitt an; beim ersten Fehler abbrechen
    for (let i = 0; i < menge; i++) {
      const result = await createSchuljahresabschnitt(richtungGewaehlt)
      if (!result.success || !result.abschnitt) {
        errorMessage.value = `Anlegen fehlgeschlagen: ${result.error ?? 'unerwartete Antwort des Servers'}`
        break
      }
      angelegt.push(abschnittLabel(result.abschnitt))
    }
    await loadAbschnitte()
  } finally {
    creating.value = false
    anzahl.value = 1
  }

  if (angelegt.length > 0) {
    successMessage.value = `Angelegt: ${angelegt.join(', ')}`
  }
}

onMounted(async () => {
  void fetchServerVersion()
    .then(v => { serverVersion.value = v })
    .catch(() => { serverVersion.value = '' })
  await loadAbschnitte()
})
</script>

<style scoped>
.table-view {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem 1.5rem;
}

.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

h2 {
  margin: 0;
  font-size: 1.6rem;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.content-grid {
  display: grid;
  grid-template-columns: minmax(280px, 1.5fr) minmax(240px, 1fr);
  gap: 1rem;
  align-items: start;
}

.panel {
  border: 1px solid var(--p-surface-border);
  border-radius: 8px;
  background: var(--p-surface-card);
  padding: 0.75rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.panel h3 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
}

.panel-hint {
  margin: 0;
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.panel :deep(.p-message-text) {
  font-size: 0.9rem;
}

.data-table :deep(thead th),
.data-table :deep(tbody td) {
  font-size: 0.9rem;
  padding: 0.35rem 0.6rem;
  white-space: nowrap;
}

.data-table :deep(.p-tag) {
  font-size: 0.8rem;
  padding: 0.15rem 0.45rem;
}

.form-grid {
  display: grid;
  gap: 0.75rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field label {
  font-weight: 600;
  font-size: 0.9rem;
}

.field small {
  color: var(--p-text-muted-color);
  font-size: 0.85rem;
}

.w-full {
  width: 100%;
}

.create-panel :deep(.p-inputnumber-input),
.create-panel :deep(.p-select-label) {
  font-size: 0.9rem;
  padding: 0.35rem 0.5rem;
}

.create-panel :deep(.p-select-dropdown .p-icon) {
  width: 0.8rem;
  height: 0.8rem;
}

.create-panel :deep(.p-button) {
  font-size: 0.9rem;
  padding: 0.35rem 0.75rem;
  align-self: flex-start;
}

.create-panel :deep(.p-button .p-button-icon) {
  font-size: 0.9rem;
}

@media (max-width: 980px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}
</style>
