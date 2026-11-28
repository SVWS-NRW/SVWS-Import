<template>
  <div class="wizard-view">

    <!-- Schritt-Leiste -->
    <div class="wizard-steps">
      <template v-for="(step, idx) in STEPS" :key="step.key">
        <div
          class="wizard-step"
          :class="{
            'is-active':    wizardStore.currentStep === step.key,
            'is-done':      wizardStore.completedSteps.has(step.key),
            'is-clickable': idx <= wizardStore.currentStepIndex,
          }"
          @click="wizardStore.goToStep(step.key)"
        >
          <div class="step-dot">
            <i v-if="wizardStore.completedSteps.has(step.key)" class="pi pi-check" />
            <span v-else>{{ idx + 1 }}</span>
          </div>
          <span class="step-label">{{ step.label }}</span>
        </div>
        <div
          v-if="idx < STEPS.length - 1"
          class="step-connector"
          :class="{ 'is-done': wizardStore.completedSteps.has(step.key) }"
        />
      </template>
    </div>

    <!-- Schritt-Inhalt -->
    <div class="wizard-content" :class="{ 'is-grid-step': wizardStore.currentStep === 'edit' }">

      <!-- Schritt 1: Modul & Datei wählen -->
      <div v-if="wizardStore.currentStep === 'upload'" class="upload-step">
        <h3 class="content-title">Importmodul &amp; Datei wählen</h3>

        <div class="module-grid">
          <div
            v-for="mod in importModules"
            :key="mod.id"
            class="module-card"
            :class="{ active: wizardStore.selectedModule?.id === mod.id, 'coming-soon': mod.comingSoon }"
            :title="mod.comingSoon ? 'Noch nicht verfügbar' : mod.description"
            :aria-disabled="mod.comingSoon"
            @click="!mod.comingSoon && wizardStore.setModule(mod)"
          >
            <i :class="[mod.icon, 'module-icon']" />
            <strong>{{ mod.label }}</strong>
            <span v-if="mod.comingSoon" class="coming-soon-badge">In Vorbereitung</span>
          </div>
        </div>

        <div class="upload-row">
          <FileUpload
            mode="basic"
            :auto="false"
            :multiple="false"
            accept=".csv,.xlsx,.xls,.dat"
            chooseLabel="Datei auswählen"
            chooseIcon="pi pi-folder-open"
            :maxFileSize="10000000"
            @select="onFileSelect"
          />
          <Button
            label="Weiter"
            icon="pi pi-arrow-right"
            iconPos="right"
            size="small"
            :disabled="!canGoNext"
            :loading="parsing"
            @click="goNext"
          />
        </div>

        <Message v-if="parseError" severity="error" :closable="true" @close="parseError = ''">
          {{ parseError }}
        </Message>
      </div>

      <!-- Schritt 2: Rohdaten-Vorschau -->
      <template v-else-if="wizardStore.currentStep === 'preview'">
        <div class="content-header">
          <h3 class="content-title">Rohdaten-Vorschau</h3>
          <div class="preview-meta">
            <Tag :value="`${wizardStore.rawData?.totalRows} Zeilen`" severity="secondary" />
            <Tag :value="`${wizardStore.rawData?.columns.length} Spalten`" severity="secondary" />
            <span class="file-badge">
              <i class="pi pi-file" />
              {{ wizardStore.rawData?.fileName }}
            </span>
          </div>
        </div>

        <div class="preview-table-wrap">
          <DataTable
            :value="wizardStore.rawData?.rows.slice(0, 50) ?? []"
            size="small"
            stripedRows
            tableStyle="width: max-content; min-width: 100%"
            class="preview-table"
          >
            <Column
              v-for="col in wizardStore.rawData?.columns ?? []"
              :key="col.index"
              :header="col.name"
              style="min-width: 120px"
            >
              <template #body="{ data }">{{ data[col.name] }}</template>
            </Column>
          </DataTable>
        </div>
        <small v-if="(wizardStore.rawData?.totalRows ?? 0) > 50" class="preview-note">
          Vorschau zeigt 50 von {{ wizardStore.rawData?.totalRows }} Zeilen.
          Alle Zeilen werden importiert.
        </small>
      </template>

      <!-- Schritt 3: Spalten-Mapping -->
      <template v-else-if="wizardStore.currentStep === 'mapping'">
        <StepColumnMapping
          v-if="wizardStore.rawData && wizardStore.selectedModule"
          :moduleId="wizardStore.selectedModule.id"
          :rawColumns="wizardStore.rawData.columns"
          :fields="wizardStore.selectedModule.fields"
          :initialMapping="wizardStore.columnMapping"
          @update:mapping="wizardStore.setColumnMapping"
        />
      </template>

      <!-- Schritt 4: Daten prüfen & korrigieren -->
      <template v-else-if="wizardStore.currentStep === 'edit'">
        <StepDataPreview
          v-if="wizardStore.selectedModule"
          :module="wizardStore.selectedModule"
        />
      </template>

      <!-- Schritt 5: Senden -->
      <template v-else-if="wizardStore.currentStep === 'send'">
        <StepSend
          v-if="wizardStore.selectedModule"
          :module="wizardStore.selectedModule"
        />
      </template>

    </div>

    <!-- Footer: Navigation; in Schritt 1 steht „Weiter“ neben der Dateiauswahl -->
    <div v-if="wizardStore.currentStep !== 'upload'" class="wizard-footer">
      <Button
        v-if="wizardStore.currentStepIndex > 0"
        label="Zurück"
        icon="pi pi-arrow-left"
        severity="secondary"
        outlined
        size="small"
        @click="goBack"
      />
      <span class="footer-spacer" />
      <Button
        v-if="wizardStore.currentStep !== 'send'"
        label="Weiter"
        icon="pi pi-arrow-right"
        iconPos="right"
        size="small"
        :disabled="!canGoNext"
        :loading="parsing"
        @click="goNext"
      />
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { useWizardStore } from '@/stores/wizardStore'
import type { WizardStep } from '@/stores/wizardStore'
import { importModules } from '@/schemas'
import { parseRawFile } from '@/utils/rawParser'
import { applyMapping } from '@/utils/applyMapping'
import { loadKataloge } from '@/services/katalogService'
import { toAppError } from '@/services/errorService'
import StepColumnMapping from '@/components/import/StepColumnMapping.vue'
import StepDataPreview from '@/components/import/StepDataPreview.vue'
import StepSend from '@/components/import/StepSend.vue'

const STEPS: { key: WizardStep; label: string }[] = [
  { key: 'upload',  label: 'Datei & Modul' },
  { key: 'preview', label: 'Vorschau'      },
  { key: 'mapping', label: 'Spalten'       },
  { key: 'edit',    label: 'Prüfen'        },
  { key: 'send',    label: 'Senden'        },
]

const wizardStore = useWizardStore()

const selectedFile = ref<File | null>(null)
const parsing      = ref(false)
const parseError   = ref('')

function onFileSelect(event: { files: File[] }): void {
  selectedFile.value = event.files[0] ?? null
  parseError.value = ''
}

const canGoNext = computed((): boolean => {
  if (wizardStore.currentStep === 'upload') {
    return wizardStore.selectedModule !== null && selectedFile.value !== null
  }
  return wizardStore.canAdvance
})

async function goNext(): Promise<void> {
  if (wizardStore.currentStep === 'upload') {
    if (!selectedFile.value) return
    parsing.value = true
    parseError.value = ''
    try {
      const [rawData, kataloge] = await Promise.all([
        parseRawFile(selectedFile.value),
        loadKataloge(),
      ])
      const modulKataloge = await wizardStore.selectedModule?.ladeKataloge?.()
      wizardStore.setRawData(rawData)
      // Der Zielabschnitt wird je Datei neu vorgeschlagen
      wizardStore.setContext({ kataloge: { ...kataloge, ...modulKataloge }, idSchuljahresabschnitt: undefined })
      wizardStore.advanceStep()
    } catch (e) {
      parseError.value = toAppError(e, 'ImportWizard').messageUser
    } finally {
      parsing.value = false
    }
    return
  }
  if (wizardStore.currentStep === 'mapping') {
    const { rawData, columnMapping, selectedModule } = wizardStore
    if (!rawData || !columnMapping || !selectedModule) return
    wizardStore.setMappedRows(applyMapping(rawData, columnMapping, selectedModule, wizardStore.context))
    wizardStore.advanceStep()
    return
  }

  wizardStore.advanceStep()
}

function goBack(): void {
  const prev = STEPS[wizardStore.currentStepIndex - 1]
  if (prev) wizardStore.goToStep(prev.key)
}
</script>

<style scoped>
.wizard-view {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* ── Schritt-Leiste ──────────────────────────────────────────────────────── */

.wizard-steps {
  display: flex;
  align-items: center;
  justify-content: center;
  /* Abstand zur Kopfzeile wie auf dem Import- und Export-Dashboard; die Leiste steht darunter */
  margin-top: 5rem;
  padding: 0.6rem 1.5rem;
  flex-shrink: 0;
}

.wizard-step {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: default;
  white-space: nowrap;
}

.wizard-step.is-clickable {
  cursor: pointer;
}

.step-dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid var(--p-content-border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--p-text-muted-color);
  background: var(--p-content-background);
  flex-shrink: 0;
  transition: border-color 0.2s, background 0.2s, color 0.2s;
}

.wizard-step.is-active .step-dot {
  border-color: var(--p-primary-color);
  background: var(--p-primary-color);
  color: #fff;
}

.wizard-step.is-done .step-dot {
  border-color: var(--p-primary-color);
  background: var(--p-primary-50);
  color: var(--p-primary-color);
}

.dark .wizard-step.is-done .step-dot {
  background: color-mix(in srgb, var(--p-primary-color) 18%, transparent);
}

.step-label {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
  transition: color 0.2s;
}

.wizard-step.is-active .step-label {
  color: var(--p-primary-color);
  font-weight: 600;
}

.wizard-step.is-done .step-label {
  color: var(--p-text-color);
}

.step-connector {
  /* begrenzte Länge, damit die Schritte als Block in der Mitte stehen */
  flex: 0 1 7rem;
  height: 2px;
  background: var(--p-content-border-color);
  margin: 0 0.5rem;
  min-width: 1rem;
  transition: background 0.2s;
}

.step-connector.is-done {
  background: var(--p-primary-color);
}

/* ── Schritt-Inhalt ──────────────────────────────────────────────────────── */

.wizard-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem 1.5rem;
  overflow-y: auto;
  overflow-x: hidden;
}

.wizard-content.is-grid-step {
  overflow: hidden;
  padding: 0.75rem 1.5rem;
  gap: 0;
}

.content-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  flex-shrink: 0;
}

.content-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.preview-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.preview-note {
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.file-badge {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

.preview-table-wrap {
  overflow-x: auto;
  min-width: 0;
}

.preview-table-wrap :deep(.p-datatable-table-container) {
  overflow: visible !important;
}

/* Schritt 1: zentriert, Breite wie auf dem Import-Dashboard */

.upload-step {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  width: 100%;
  max-width: calc(1040px - 3rem);
  margin: 0 auto;
  padding-top: 1rem;
}

.upload-step .content-title {
  text-align: center;
}

/* Modul-Karten: Flexbox statt Raster, damit auch eine unvollständige Reihe mittig steht */

.module-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
}

.module-card {
  /* vier je Reihe */
  flex: 0 0 calc((100% - 3 * 0.75rem) / 4);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.4rem;
  padding: 1rem 0.75rem;
  border: 2px solid var(--p-content-border-color);
  border-radius: 8px;
  cursor: pointer;
  background: var(--p-content-background);
  transition: border-color 0.15s, background 0.15s;
}

.module-card:hover {
  border-color: var(--p-primary-400);
}

.module-card.coming-soon {
  opacity: 0.55;
  cursor: not-allowed;
  border-style: dashed;
}

.module-card.coming-soon:hover {
  border-color: var(--p-content-border-color);
}

.coming-soon-badge {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--p-text-muted-color);
  background: var(--p-surface-200, #e5e7eb);
  border-radius: 4px;
  padding: 0.15rem 0.5rem;
}

.dark .coming-soon-badge {
  background: var(--p-surface-700, #374151);
}

.module-card.active {
  border-color: var(--p-primary-color);
  background: var(--p-primary-50);
}

.dark .module-card.active {
  background: color-mix(in srgb, var(--p-primary-color) 15%, transparent);
}

@media (max-width: 900px) {
  .module-card {
    flex-basis: calc((100% - 2 * 0.75rem) / 3);
  }
}

@media (max-width: 640px) {
  .module-card {
    flex-basis: calc((100% - 0.75rem) / 2);
  }
}

.module-icon {
  font-size: 1.8rem;
  color: var(--p-primary-color);
}

.module-card strong {
  display: block;
  font-size: 0.95rem;
  line-height: 1.2;
}

/* Datei-Upload */

.upload-row {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12rem;
  /* setzt die Dateiauswahl von den Modul-Kacheln ab (zusätzlich zum Abstand von .upload-step) */
  margin-top: 2rem;
}

/* „Weiter“ so groß wie der Button der Dateiauswahl */
.upload-row :deep(.p-button) {
  font-size: 0.9rem;
  padding: 0.35rem 0.75rem;
}

.upload-row :deep(.p-button .p-button-icon) {
  font-size: 0.9rem;
}

/* ── Footer ──────────────────────────────────────────────────────────────── */

.wizard-footer {
  display: flex;
  align-items: center;
  padding: 0.6rem 1.5rem;
  border-top: 1px solid var(--p-content-border-color);
  background: var(--p-content-background);
  flex-shrink: 0;
}

:deep(.p-datatable thead th),
:deep(.p-datatable tbody td) {
  font-size: 0.9rem;
  padding: 0.35rem 0.6rem;
}

:deep(.p-fileupload-basic .p-button) {
  font-size: 0.9rem;
  padding: 0.35rem 0.75rem;
}

:deep(.p-fileupload-label) {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

:deep(.p-tag) {
  font-size: 0.8rem;
  padding: 0.15rem 0.45rem;
}

.wizard-footer :deep(.p-button) {
  font-size: 0.9rem;
  padding: 0.35rem 0.75rem;
}

.wizard-footer :deep(.p-button .p-button-icon) {
  font-size: 0.9rem;
}

.footer-spacer {
  flex: 1;
}
</style>
