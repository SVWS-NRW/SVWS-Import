<template>
  <div class="tab-view">
    <div class="table-header">
      <span class="zusammenfassung">
        <template v-if="aenderungen > 0">{{ aenderungen }} {{ aenderungen === 1 ? 'Änderung' : 'Änderungen' }}</template>
        <template v-else>Keine Änderungen</template>
        <span v-if="fehler > 0" class="fehler-text"> · {{ fehler }} {{ fehler === 1 ? 'Fehler' : 'Fehler' }}</span>
      </span>
      <div class="header-actions">
        <FileUpload
          :key="fileKey"
          mode="basic"
          :auto="false"
          :multiple="false"
          accept=".csv,.dat,.txt"
          chooseLabel="Datei laden"
          chooseIcon="pi pi-folder-open"
          :maxFileSize="1000000"
          @select="onFileSelect"
        />
        <Button
          v-if="gruppe === 'adresse'"
          v-tooltip.top="'Adressdaten der eigenen Schule aus der Landesschulliste übernehmen'"
          label="Aus Landesschulliste"
          icon="pi pi-list-check"
          severity="secondary"
          outlined
          size="small"
          :disabled="!store.stammdaten"
          @click="ausLandesschulliste"
        />
        <Button
          :label="aenderungen > 0 ? `${aenderungen} übernehmen` : 'Übernehmen'"
          icon="pi pi-upload"
          size="small"
          :disabled="aenderungen === 0 || store.senden"
          :loading="store.senden"
          @click="uebernehmen"
        />
        <Button
          label="Verwerfen"
          icon="pi pi-times"
          severity="danger"
          text
          size="small"
          :disabled="!hatNeueWerte"
          @click="verwerfen"
        />
        <Button
          v-tooltip.top="'Stammdaten aus Datenbank laden'"
          icon="pi pi-refresh"
          severity="secondary"
          size="small"
          text
          :loading="store.laden"
          @click="emit('neuLaden')"
        />
      </div>
    </div>

    <Message v-if="meldung" :severity="meldung.art" :closable="true" @close="meldung = null">
      {{ meldung.text }}
    </Message>

    <Message severity="info" :closable="false">
      <slot name="hinweis" />
      Spalten der Datei:
      <template v-for="(f, i) in store.felder(gruppe)" :key="f.feld">
        <strong>{{ f.feld }}</strong>{{ i < store.felder(gruppe).length - 1 ? ', ' : '.' }}
      </template>
      Leere Werte in der Datei ändern nichts. Erst <strong>„Übernehmen“</strong> schreibt die Änderungen in die Datenbank.
    </Message>

    <table v-if="store.stammdaten" class="felder">
      <thead>
        <tr>
          <th class="spalte-feld">Feld</th>
          <th>In SVWS</th>
          <th>Neuer Wert</th>
          <th class="spalte-status">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="z in zeilen" :key="z.feld.feld" :class="{ geaendert: z.aenderung && !z.fehler, fehlerhaft: z.fehler }">
          <td class="spalte-feld">{{ z.feld.titel }}</td>
          <td class="aktuell">{{ z.aktuell || '–' }}</td>
          <td>
            <div class="eingabe">
              <InputText
                v-if="z.feld.typ === 'text'"
                :modelValue="z.neu ?? ''"
                :placeholder="z.neu === undefined ? 'unverändert' : 'leeren'"
                :maxlength="z.feld.maxLaenge ? z.feld.maxLaenge + 20 : undefined"
                size="small"
                fluid
                @update:modelValue="v => store.setzeWert(z.feld.feld, v ?? '')"
              />
              <Select
                v-else
                :modelValue="auswahlWert(z)"
                :options="optionen(z)"
                optionLabel="label"
                optionValue="value"
                placeholder="unverändert"
                size="small"
                fluid
                @update:modelValue="v => store.setzeWert(z.feld.feld, v ?? undefined)"
              />
              <Button
                v-if="z.neu !== undefined"
                v-tooltip.top="'Keine Änderung'"
                icon="pi pi-undo"
                severity="secondary"
                text
                rounded
                size="small"
                @click="store.setzeWert(z.feld.feld, undefined)"
              />
            </div>
          </td>
          <td class="spalte-status">
            <span v-if="z.fehler" class="status-fehler" :title="z.fehler">✖ {{ z.fehler }}</span>
            <span v-else-if="z.aenderung" class="status-aenderung">● wird geändert</span>
            <span v-else-if="z.neu !== undefined" class="status-gleich">✔ unverändert</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import { SCHUL_FELDER, findeMerkmal, type SchulFeldGruppe } from '@/models/SchulStammdatenImport'
import { useSchuleStammdatenImportStore, type SchulFeldZeile } from '@/stores/schuleStammdatenImport'
import { parseSchulStammdatenCsv } from '@/utils/csvParser'

const props = defineProps<{ gruppe: SchulFeldGruppe }>()
const emit = defineEmits<{ neuLaden: [] }>()

const store = useSchuleStammdatenImportStore()
const fileKey = ref(0)
const meldung = ref<{ art: 'success' | 'warn' | 'error'; text: string } | null>(null)

const zeilen = computed(() => store.zeilen(props.gruppe))
const aenderungen = computed(() => store.anzahlAenderungen(props.gruppe))
const fehler = computed(() => store.anzahlFehler(props.gruppe))
const hatNeueWerte = computed(() => zeilen.value.some(z => z.neu !== undefined))

function optionen(z: SchulFeldZeile): { label: string; value: string }[] {
  if (z.feld.typ === 'janein') return [{ label: 'ja', value: 'ja' }, { label: 'nein', value: 'nein' }]
  return (store.kataloge[z.feld.katalog!] ?? [])
    .filter(e => !e.schulformen || e.schulformen.includes(store.schulform ?? ''))
    .map(e => ({ label: `${e.schluessel} – ${e.text}`, value: e.schluessel }))
}

/** Wert der Auswahl; Werte aus der Datei werden auf die Schreibweise der Optionen gebracht */
function auswahlWert(z: SchulFeldZeile): string | undefined {
  if (z.neu === undefined) return undefined
  if (z.feld.typ === 'janein') return z.apiWert === true ? 'ja' : z.apiWert === false ? 'nein' : z.neu
  return findeMerkmal(store.kataloge[z.feld.katalog!] ?? [], z.neu)?.schluessel ?? z.neu
}

async function onFileSelect(event: { files: File[] }): Promise<void> {
  const file = event.files[0]
  fileKey.value++
  if (!file) return
  try {
    const { werte, unbekannt } = await parseSchulStammdatenCsv(file, SCHUL_FELDER)
    const { uebernommen, nichtAnSchulform } = store.uebernimmWerte(werte)
    const hinweise = [
      unbekannt.length > 0 ? `Unbekannte Spalten übergangen: ${unbekannt.join(', ')}.` : '',
      nichtAnSchulform.length > 0 ? `An der Schulform ${store.schulform} nicht vorgesehen: ${nichtAnSchulform.join(', ')}.` : '',
    ].filter(Boolean)
    meldung.value = {
      art: hinweise.length > 0 || uebernommen === 0 ? 'warn' : 'success',
      text: `${uebernommen} Werte aus der Datei übernommen. ${hinweise.join(' ')}`.trim(),
    }
  } catch (e) {
    meldung.value = { art: 'error', text: e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei' }
  }
}

async function ausLandesschulliste(): Promise<void> {
  const ergebnis = await store.adresseAusLandesschulliste()
  meldung.value = ergebnis.error
    ? { art: 'error', text: ergebnis.error }
    : { art: 'success', text: `${ergebnis.uebernommen} Werte aus der Landesschulliste übernommen (Schulnummer ${store.schulnummer}).` }
}

async function uebernehmen(): Promise<void> {
  const ergebnis = await store.sende(props.gruppe)
  meldung.value = ergebnis.error
    ? { art: 'error', text: ergebnis.gesendet > 0 ? `${ergebnis.gesendet} Änderungen gespeichert, danach: ${ergebnis.error}` : ergebnis.error }
    : { art: 'success', text: `${ergebnis.gesendet} ${ergebnis.gesendet === 1 ? 'Änderung' : 'Änderungen'} gespeichert.` }
}

function verwerfen(): void {
  store.verwerfen(props.gruppe)
  meldung.value = null
}
</script>

<style scoped>
.tab-view {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding-top: 0.75rem;
}

.table-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.zusammenfassung {
  font-size: 0.95rem;
  font-weight: 600;
}

.fehler-text {
  color: #ef4444;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
}

.felder {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
}

.felder th,
.felder td {
  text-align: left;
  padding: 0.4rem 0.6rem;
  border-bottom: 1px solid var(--p-content-border-color);
  vertical-align: middle;
}

.felder th {
  font-weight: 600;
  color: var(--p-text-muted-color);
}

.spalte-feld {
  width: 260px;
  font-weight: 500;
}

.spalte-status {
  width: 280px;
}

.aktuell {
  color: var(--p-text-muted-color);
}

.eingabe {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

tr.geaendert {
  background: color-mix(in srgb, #f59e0b 10%, transparent);
}

tr.fehlerhaft {
  background: color-mix(in srgb, #ef4444 10%, transparent);
}

.status-fehler { color: #ef4444; }
.status-aenderung { color: #f59e0b; }
.status-gleich { color: #22c55e; }

:deep(.header-actions .p-button),
:deep(.p-fileupload-basic .p-button) {
  padding: 0.35rem 0.75rem;
  font-size: 0.9rem;
}

:deep(.p-fileupload-label),
:deep(.p-fileupload-basic-content > span:not([class*="p-button"])) {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}
</style>
