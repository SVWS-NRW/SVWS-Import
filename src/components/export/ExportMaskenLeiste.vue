<template>
  <div class="config-section masken">
    <h3 class="section-title">Exportmaske</h3>
    <div class="masken-row">
      <Select
        :modelValue="ausgewaehlt"
        :options="masken"
        optionLabel="name"
        optionValue="schluessel"
        :placeholder="masken.length ? 'Maske laden…' : 'Keine Masken vorhanden'"
        :disabled="masken.length === 0"
        :loading="laedt"
        showClear
        size="small"
        class="masken-select"
        aria-label="Exportmaske"
        @update:modelValue="waehle"
      />
      <Button
        icon="pi pi-refresh"
        size="small"
        severity="secondary"
        text
        :loading="laedt"
        aria-label="Masken neu laden"
        v-tooltip.top="'Masken neu laden'"
        @click="lade"
      />
      <!-- Der Server erlaubt das Schreiben globaler Einstellungen nur Administratoren -->
      <template v-if="auth.istAdmin">
        <Button
          label="Speichern unter…"
          icon="pi pi-plus"
          size="small"
          severity="secondary"
          :disabled="felder.length === 0 || arbeitet"
          @click="oeffneDialog"
        />
        <Button
          v-if="aktiveMaske"
          label="Überschreiben"
          icon="pi pi-save"
          size="small"
          severity="secondary"
          :disabled="!geaendert || felder.length === 0 || arbeitet"
          @click="frageUeberschreiben(aktiveMaske)"
        />
        <Button
          v-if="aktiveMaske"
          label="Löschen"
          icon="pi pi-trash"
          size="small"
          severity="danger"
          text
          :disabled="arbeitet"
          @click="frageLoeschen(aktiveMaske)"
        />
      </template>
    </div>
    <Message v-if="fehler" severity="error" :closable="true" @close="fehler = ''">{{ fehler }}</Message>

    <Dialog v-model:visible="dialogOffen" header="Exportmaske speichern" modal :style="{ width: '26rem' }">
      <form class="masken-form" @submit.prevent="speichereUnter">
        <label for="maske-name">Name</label>
        <InputText id="maske-name" v-model="neuerName" maxlength="100" autofocus />
        <p class="masken-hinweis">Gespeichert werden die ausgewählten Felder und das Format – für alle Benutzer.</p>
        <div class="masken-form-actions">
          <Button type="button" label="Abbrechen" severity="secondary" text @click="dialogOffen = false" />
          <Button type="submit" label="Speichern" icon="pi pi-save" :disabled="!neuerName.trim()" />
        </div>
      </form>
    </Dialog>
    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ConfirmDialog from 'primevue/confirmdialog'
import { useConfirm } from 'primevue/useconfirm'
import type { ExportFormat, ExportMaske, ExportMaskeInhalt } from '@/models/ExportMaske'
import {
  fetchExportMasken, createExportMaske, updateExportMaske, deleteExportMaske,
} from '@/services/exportMaskenService'
import { toAppError } from '@/services/errorService'
import { useAuthStore } from '@/stores/auth'

/** Beim Wechsel der Exportart muss die Komponente neu erzeugt werden (:key) */
const props = defineProps<{
  exportArt: string
  felder: string[]
  format: ExportFormat
  verfuegbareFelder: string[]
}>()

const emit = defineEmits<{ anwenden: [felder: string[], format: ExportFormat] }>()

const confirm = useConfirm()
const auth    = useAuthStore()

const masken      = ref<ExportMaske[]>([])
const ausgewaehlt = ref<string | null>(null)
const laedt       = ref(false)
const arbeitet    = ref(false)
const fehler      = ref('')
const dialogOffen = ref(false)
const neuerName   = ref('')

const aktiveMaske = computed(() => masken.value.find(m => m.schluessel === ausgewaehlt.value))

/** Felder, die es in dieser App-Version nicht (mehr) gibt, werden ignoriert */
const bekannteFelder = (m: ExportMaske) => m.felder.filter(f => props.verfuegbareFelder.includes(f))

const geaendert = computed(() => {
  const m = aktiveMaske.value
  return !!m && (m.format !== props.format || bekannteFelder(m).join() !== props.felder.join())
})

function waehle(schluessel: string | null): void {
  ausgewaehlt.value = schluessel
  const m = aktiveMaske.value
  if (m) emit('anwenden', bekannteFelder(m), m.format)
}

async function lade(): Promise<void> {
  laedt.value = true
  fehler.value = ''
  try {
    masken.value = await fetchExportMasken(props.exportArt)
    if (!aktiveMaske.value) ausgewaehlt.value = null
  } catch (e) {
    fehler.value = `Exportmasken konnten nicht geladen werden: ${toAppError(e).messageUser}`
  } finally {
    laedt.value = false
  }
}

/** Führt eine Änderung auf dem Server aus und lädt die Liste danach neu */
async function aendere(aktion: () => Promise<string | null>): Promise<void> {
  arbeitet.value = true
  fehler.value = ''
  try {
    const schluessel = await aktion()
    await lade()
    ausgewaehlt.value = schluessel
  } catch (e) {
    fehler.value = `Exportmaske konnte nicht gespeichert werden: ${toAppError(e).messageUser}`
  } finally {
    arbeitet.value = false
  }
}

function aktuellerInhalt(name: string): ExportMaskeInhalt {
  return { name, felder: [...props.felder], format: props.format }
}

function oeffneDialog(): void {
  neuerName.value = ''
  dialogOffen.value = true
}

async function speichereUnter(): Promise<void> {
  const name = neuerName.value.trim()
  if (!name) return
  dialogOffen.value = false
  // Namen sind je Exportart eindeutig (ohne Beachtung der Groß-/Kleinschreibung)
  await lade()
  if (fehler.value) return
  const vorhanden = masken.value.find(m => m.name.toLowerCase() === name.toLowerCase())
  if (vorhanden) {
    frageUeberschreiben(vorhanden, name)
    return
  }
  await aendere(() => createExportMaske(props.exportArt, aktuellerInhalt(name)))
}

function frageUeberschreiben(maske: ExportMaske, name = maske.name): void {
  confirm.require({
    message: `Maske „${maske.name}“ mit der aktuellen Auswahl überschreiben?`,
    header: 'Exportmaske überschreiben',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Überschreiben',
    rejectLabel: 'Abbrechen',
    accept: () => aendere(async () => {
      await updateExportMaske(maske.schluessel, aktuellerInhalt(name))
      return maske.schluessel
    }),
  })
}

function frageLoeschen(maske: ExportMaske): void {
  confirm.require({
    message: `Maske „${maske.name}“ für alle Benutzer löschen?`,
    header: 'Exportmaske löschen',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Löschen',
    rejectLabel: 'Abbrechen',
    accept: () => aendere(async () => {
      await deleteExportMaske(maske.schluessel)
      return null
    }),
  })
}

onMounted(lade)
</script>

<style scoped>
.masken { display: flex; flex-direction: column; gap: 0.5rem; }
.masken .section-title { margin: 0; font-size: 1.1rem; font-weight: 600; }
.masken-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.masken-select { min-width: 18rem; }
.masken-hinweis { margin: 0; font-size: 0.85rem; color: var(--p-text-muted-color); }
.masken-form { display: flex; flex-direction: column; gap: 0.5rem; }
.masken-form-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; }
</style>
