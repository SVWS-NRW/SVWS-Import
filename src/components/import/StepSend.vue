<template>
  <div class="step-send">

    <!-- ── Zusammenfassung ─────────────────────────────────────────────── -->
    <div class="summary-card">
      <div class="summary-row">
        <span class="summary-label">Modul</span>
        <span class="summary-value">
          <i :class="module.icon" style="margin-right: 0.35rem" />
          {{ module.label }}
        </span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Bereit</span>
        <span class="summary-value ready">{{ readyCount }} Datensätze</span>
      </div>
      <div v-if="wizardStore.errorCount > 0" class="summary-row">
        <span class="summary-label">Übersprungen</span>
        <span class="summary-value error">
          {{ wizardStore.errorCount }} nicht valide (werden nicht gesendet)
        </span>
      </div>
      <div v-if="authStore.baseUrl" class="summary-row">
        <span class="summary-label">Server</span>
        <span class="summary-value muted">
          {{ authStore.baseUrl }} &nbsp;/&nbsp; {{ authStore.schema }}
        </span>
      </div>
    </div>

    <!-- ── Kontextdaten (modulabhängig) ───────────────────────────────── -->
    <div v-if="module.brauchtAbschnitt" class="context-section">
      <div class="section-title">Kontextdaten</div>
      <div class="context-row">
        <label class="context-label">Schuljahresabschnitt *</label>
        <Select
          v-if="schuleStore.loaded"
          v-model="idSchuljahresabschnitt"
          :options="schuleStore.abschnitteOptions"
          optionLabel="label"
          optionValue="id"
          placeholder="Abschnitt wählen"
          :disabled="uploading || isDone"
          size="small"
          style="width: 220px"
        />
        <InputNumber
          v-else
          v-model="idSchuljahresabschnitt"
          :min="1"
          :disabled="uploading || isDone"
          size="small"
          style="width: 100px"
        />
        <small class="context-hint">
          {{ module.entityType === 'klassen'
            ? 'In welchem Schuljahresabschnitt sollen die Klassen angelegt werden?'
            : 'Welchem Schuljahresabschnitt sollen die Schüler zugeordnet werden?' }}
        </small>
      </div>
      <Message v-if="abschnittWarnung" severity="warn" :closable="false">{{ abschnittWarnung }}</Message>
      <Message v-for="hinweis in zielHinweise" :key="hinweis" severity="warn" :closable="false">{{ hinweis }}</Message>
    </div>

    <!-- ── Fortschritt ─────────────────────────────────────────────────── -->
    <div v-if="hasSendStarted" class="progress-section">
      <div class="progress-header">
        <span class="progress-label">
          {{ sessionSentCount }} von {{ toSendCount }} übertragen
        </span>
        <span v-if="isDone" class="done-label">
          <i class="pi pi-check-circle" />
          Abgeschlossen
        </span>
      </div>
      <ProgressBar :value="progressPercent" style="height: 0.6rem" />

      <!-- Fehlgeschlagene Zeilen -->
      <div v-if="failedRows.length > 0" class="error-list">
        <div class="error-list-title">
          <i class="pi pi-times-circle" />
          {{ failedRows.length }} Zeile(n) fehlgeschlagen
        </div>
        <div
          v-for="row in failedRows"
          :key="row._id"
          class="error-item"
        >
          <span class="error-item-label">{{ rowLabel(row) }}</span>
          <span class="error-item-msg">{{ row._serverError }}</span>
        </div>
      </div>
    </div>

    <!-- ── Aktionen ───────────────────────────────────────────────────── -->
    <div class="send-actions">
      <template v-if="!isDone">
        <div class="send-row">
          <Button
            :label="uploading ? `${sessionSentCount} / ${toSendCount}` : `${readyCount} Datensätze an SVWS senden`"
            icon="pi pi-upload"
            :disabled="readyCount === 0 || uploading || !canSend"
            :loading="uploading"
            size="small"
            @click="sendAll"
          />
          <Button
            v-if="uploading"
            label="Stoppen"
            icon="pi pi-stop"
            severity="warn"
            size="small"
            text
            @click="stopSend"
          />
        </div>
        <small v-if="katalogeLaden" class="action-hint">
          Kataloge werden geladen …
        </small>
        <small v-else-if="!canSend" class="action-hint error">
          Bitte Schuljahresabschnitt-ID angeben.
        </small>
        <small v-if="readyCount === 0" class="action-hint">
          Keine validen Datensätze zum Senden.
        </small>
      </template>

      <template v-else>
        <div class="done-summary">
          <Tag
            v-if="successCount > 0"
            :value="`✓ ${successCount} erfolgreich übertragen`"
            severity="success"
          />
          <Tag
            v-if="failedRows.length > 0"
            :value="`✖ ${failedRows.length} fehlgeschlagen`"
            severity="danger"
          />
        </div>
        <Button
          v-if="failedRows.some(r => !r._sent)"
          label="Fehlgeschlagene erneut senden"
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          size="small"
          @click="retryFailed"
        />
      </template>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import ProgressBar from 'primevue/progressbar'
import Tag from 'primevue/tag'
import { useWizardStore } from '@/stores/wizardStore'
import { useAuthStore } from '@/stores/auth'
import Message from 'primevue/message'
import { useSchuleStore } from '@/stores/schule'
import { abschnittLabel } from '@/models/Schule'
import { pruefeKlassenUndJahrgaenge } from '@/utils/schuelerZuordnung'
import { sendMappedRow, fetchKlassenDetails, fetchJahrgaenge, buildKlassenMap, buildJahrgaengeMap, buildJahrgangJeKlasseMap, ladeSchuelerZuordnungKataloge } from '@/services/svwsService'
import type { ImportModule, MappedRow } from '@/models/ImportSchema'

const props = defineProps<{ module: ImportModule }>()

const wizardStore = useWizardStore()
const authStore   = useAuthStore()
const schuleStore = useSchuleStore()

// ── Kontext ────────────────────────────────────────────────────────────────

const idSchuljahresabschnitt = computed({
  get: () => wizardStore.context.idSchuljahresabschnitt ?? 0,
  set: (v: number) => wizardStore.setContext({ idSchuljahresabschnitt: v }),
})

/** Verschiedene Angaben „Schuljahr/Abschnitt“ in der Datei (nur Module mit diesen Feldern) */
const abschnitteLautDatei = computed(() => [...new Set(
  wizardStore.mappedRows
    .map(r => [String(r.jahr ?? '').trim(), String(r.abschnitt ?? '').trim()])
    .filter(([jahr, abschnitt]) => jahr && abschnitt)
    .map(([jahr, abschnitt]) => `${jahr}/${abschnitt}`),
)])

const findeAbschnitt = (angabe: string) =>
  schuleStore.abschnitte.find(a => `${a.schuljahr}/${a.abschnitt}` === angabe)

const abschnittWarnung = computed(() => {
  if (props.module.entityType !== 'klassen') return ''
  const datei = abschnitteLautDatei.value
  if (datei.length > 1) {
    return `Die Datei enthält Klassen aus mehreren Abschnitten (${datei.join(', ')}). Alle werden in den gewählten Abschnitt angelegt.`
  }
  const gewaehlt = schuleStore.abschnittForId(idSchuljahresabschnitt.value)
  if (datei.length === 1 && gewaehlt && `${gewaehlt.schuljahr}/${gewaehlt.abschnitt}` !== datei[0]) {
    const fehlt = findeAbschnitt(datei[0]) ? '' : ' Dieser Abschnitt ist in SVWS nicht vorhanden.'
    return `Die Datei nennt den Abschnitt ${datei[0]}, gewählt ist ${abschnittLabel(gewaehlt)}.${fehlt}`
  }
  return ''
})

onMounted(() => {
  if (!schuleStore.loaded) return
  if (wizardStore.context.idSchuljahresabschnitt) return
  // Bei Klassen wird der Abschnitt der Datei vorgeschlagen, wenn er eindeutig ist und existiert
  const ausDatei = props.module.entityType === 'klassen' && abschnitteLautDatei.value.length === 1
    ? findeAbschnitt(abschnitteLautDatei.value[0])?.id
    : undefined
  const defaultId = ausDatei ?? schuleStore.aktuellerAbschnittId ?? schuleStore.abschnitteOptions[0]?.id ?? null
  if (defaultId !== null) wizardStore.setContext({ idSchuljahresabschnitt: defaultId })
})

/** Solange die Kataloge laden, ist Senden gesperrt: Zeilen mit Klasse oder Jahrgang würden sonst abgelehnt */
const katalogeLaden = ref(false)

function bezeichnungFuer(abschnittId: number): string | undefined {
  const abschnitt = schuleStore.abschnittForId(abschnittId)
  return abschnitt && abschnittLabel(abschnitt)
}

async function loadSchuelerKataloge(abschnittId: number): Promise<void> {
  if (props.module.entityType !== 'schueler') return
  if (abschnittId <= 0) {
    wizardStore.setContext({
      kataloge: { ...wizardStore.context.kataloge, klassen: undefined, jahrgangJeKlasse: undefined, schuljahr: undefined, abschnittBezeichnung: undefined },
    })
    katalogeLaden.value = false
    return
  }
  katalogeLaden.value = true
  const [zuordnung, klassenUndJahrgaenge] = await Promise.all([
    ladeSchuelerZuordnungKataloge(),
    Promise.all([fetchKlassenDetails(abschnittId), fetchJahrgaenge()]).catch(() => null),
  ])
  // Inzwischen anderer Abschnitt gewählt: dessen Ladevorgang setzt die Kataloge
  if (abschnittId !== idSchuljahresabschnitt.value) return
  const [klassen, jahrgaenge] = klassenUndJahrgaenge ?? []
  wizardStore.setContext({
    kataloge: {
      ...wizardStore.context.kataloge,
      ...zuordnung,
      schuljahr: schuleStore.abschnittForId(abschnittId)?.schuljahr,
      abschnittBezeichnung: bezeichnungFuer(abschnittId),
      // Nie Klassen eines früher gewählten Abschnitts behalten; was fehlt, wird je betroffener Zeile gemeldet
      klassen:          klassen && buildKlassenMap(klassen),
      jahrgangJeKlasse: klassen && buildJahrgangJeKlasseMap(klassen),
      jahrgaenge:       jahrgaenge && buildJahrgaengeMap(jahrgaenge),
    },
  })
  katalogeLaden.value = false
}

watch(
  idSchuljahresabschnitt,
  (id) => { loadSchuelerKataloge(id) },
  { immediate: true },
)

const zielHinweise = computed(() => {
  if (props.module.entityType !== 'schueler' || katalogeLaden.value) return []
  return pruefeKlassenUndJahrgaenge(
    wizardStore.mappedRows
      .filter(r => r._valid && !r._sent)
      .map(r => ({ klasse: String(r.klasse ?? ''), jahrgang: String(r.jahrgang ?? '') })),
    wizardStore.context.kataloge ?? {},
  )
})

const canSend = computed(() => {
  if (katalogeLaden.value) return false
  if (props.module.brauchtAbschnitt) {
    return (wizardStore.context.idSchuljahresabschnitt ?? 0) > 0
  }
  return true
})

// ── Sendelogik ─────────────────────────────────────────────────────────────

const uploading        = ref(false)
const sendCancelled    = ref(false)
const hasSendStarted   = ref(false)
const toSendCount      = ref(0)
const sessionSentCount = ref(0)

const readyCount = computed(() =>
  wizardStore.mappedRows.filter(r => r._valid && !r._sent).length
)

const failedRows = computed(() =>
  wizardStore.mappedRows.filter(r => !!r._serverError) as MappedRow[]
)

const successCount = computed(() =>
  wizardStore.mappedRows.filter(r => r._sent && !r._serverError).length
)

const progressPercent = computed(() =>
  toSendCount.value > 0
    ? Math.round((sessionSentCount.value / toSendCount.value) * 100)
    : 0
)

const isDone = computed(() => hasSendStarted.value && !uploading.value)

function stopSend(): void {
  sendCancelled.value = true
}

async function sendAll() {
  const pending = wizardStore.mappedRows.filter(r => r._valid && !r._sent)
  if (pending.length === 0) return

  hasSendStarted.value   = true
  uploading.value        = true
  sendCancelled.value    = false
  toSendCount.value      = pending.length
  sessionSentCount.value = 0

  for (const row of pending) {
    if (sendCancelled.value) break
    const result = await sendMappedRow(props.module, row, wizardStore.context)
    wizardStore.markSent(row._id, result.success ? undefined : result.error, result.id !== undefined)
    sessionSentCount.value++
  }

  uploading.value = false
}

async function retryFailed() {
  const pending = failedRows.value.filter(r => !r._sent)
  if (pending.length === 0) return

  uploading.value        = true
  sendCancelled.value    = false
  toSendCount.value      = pending.length
  sessionSentCount.value = 0

  // Fehler-Status zurücksetzen, damit markSent korrekt greift
  for (const row of pending) {
    wizardStore.updateRow(row._id, { _serverError: undefined })
  }

  for (const row of pending) {
    if (sendCancelled.value) break
    const result = await sendMappedRow(props.module, row, wizardStore.context)
    wizardStore.markSent(row._id, result.success ? undefined : result.error, result.id !== undefined)
    sessionSentCount.value++
  }

  uploading.value = false
}

// ── Hilfsfunktionen ────────────────────────────────────────────────────────

function rowLabel(row: MappedRow): string {
  return props.module.fields
    .filter(f => f.required)
    .slice(0, 2)
    .map(f => String(row[f.key] ?? ''))
    .filter(Boolean)
    .join(' ') || row._id
}
</script>

<style scoped>
.step-send {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  max-width: 760px;
}

/* ── Zusammenfassung ──────────────────────────────────────────────────────── */

.summary-card {
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
  overflow: hidden;
}

.summary-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.45rem 0.9rem;
  border-bottom: 1px solid var(--p-content-border-color);
  font-size: 0.9rem;
}

.summary-row:last-child { border-bottom: none; }

.summary-label {
  width: 120px;
  flex-shrink: 0;
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.summary-value { font-weight: 500; }
.summary-value.ready { color: var(--p-green-500); }
.summary-value.error { color: var(--p-red-500); }
.summary-value.muted { color: var(--p-text-muted-color); font-weight: 400; font-size: 0.9rem; }

/* ── Kontext ──────────────────────────────────────────────────────────────── */

.context-section {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.section-title {
  font-weight: 600;
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.context-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.context-label {
  font-size: 0.9rem;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
}

.context-hint {
  color: var(--p-text-muted-color);
  font-size: 0.85rem;
}

/* ── Fortschritt ──────────────────────────────────────────────────────────── */

.progress-section {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.progress-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.9rem;
}

.progress-label { color: var(--p-text-muted-color); }

.done-label {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: var(--p-green-500);
  font-weight: 600;
  font-size: 0.9rem;
}

.error-list {
  background: color-mix(in srgb, var(--p-red-500) 5%, var(--p-content-background));
  border: 1px solid color-mix(in srgb, var(--p-red-500) 30%, var(--p-content-border-color));
  border-radius: 6px;
  overflow: hidden;
}

.error-list-title {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.45rem 0.85rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--p-red-500);
  border-bottom: 1px solid color-mix(in srgb, var(--p-red-500) 20%, var(--p-content-border-color));
}

.error-item {
  display: flex;
  gap: 0.5rem;
  padding: 0.4rem 0.85rem;
  font-size: 0.9rem;
  border-bottom: 1px solid var(--p-content-border-color);
}

.error-item:last-child { border-bottom: none; }

.error-item-label {
  font-weight: 500;
  flex-shrink: 0;
  min-width: 120px;
}

.error-item-msg { color: var(--p-red-600); }

/* ── Aktionen ─────────────────────────────────────────────────────────────── */

.send-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
}

.send-row {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.action-hint {
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.action-hint.error { color: var(--p-red-500); }

.done-summary {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

:deep(.p-button) {
  font-size: 0.9rem;
  padding: 0.35rem 0.75rem;
}
:deep(.p-button .p-button-icon) {
  font-size: 0.9rem;
}
:deep(.p-select .p-select-label) {
  font-size: 0.9rem;
  padding: 0.35rem 0.5rem;
}
:deep(.p-select .p-select-dropdown) {
  width: 1.25rem;
}
:deep(.p-select .p-select-dropdown .p-icon) {
  width: 0.6rem;
  height: 0.6rem;
}
:deep(.p-tag) {
  font-size: 0.8rem;
  padding: 0.15rem 0.45rem;
}
</style>
