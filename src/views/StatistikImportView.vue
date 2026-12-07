<template>
  <div class="statistik-import">
    <div class="kopf">
      <Button icon="pi pi-arrow-left" text rounded aria-label="Zur Anmeldung" title="Zur Anmeldung" :disabled="store.laeuft" @click="zurAnmeldung" />
      <div>
        <h2>Statistik-Datenbank aufbauen</h2>
        <span class="untertitel">SVWS-Server {{ serverName }}</span>
      </div>
    </div>

    <Message severity="info" :closable="false">
      Für Schulen, deren Daten aus einem anderen Programm stammen: Das Programm liefert alle CSV-Dateien in einem Ordner.
      SVWS-Import legt zuerst ein neues Schema an und initialisiert es mit der Schulnummer. Danach wählen Sie den Ordner
      und übernehmen alle Dateien in einem Schritt. Ein Muster für ein Berufskolleg liegt im Programmverzeichnis unter <code>examples/statistikdb-bk</code>.
    </Message>

    <!-- 1: Schule und Schema -->
    <section class="abschnitt">
      <h3><span class="nr">1</span> Schule und Schema anlegen</h3>

      <form class="formular" @submit.prevent="rootAbfragen">
        <div class="field">
          <label for="schulnummer">Schulnummer</label>
          <InputText id="schulnummer" v-model="anlage.schulnummer" placeholder="173186" maxlength="6" inputmode="numeric"
            :disabled="gesperrt" @update:modelValue="schlageSchemaVor" />
        </div>
        <div class="field">
          <label for="schema">Name des neuen Schemas</label>
          <InputText id="schema" v-model="anlage.schema" placeholder="schule_173186" :disabled="gesperrt"
            @update:modelValue="schemaGeaendert" />
        </div>
        <div class="field">
          <label for="schema-user">Datenbankbenutzer des Schemas</label>
          <InputText id="schema-user" v-model="anlage.schemaBenutzer" autocomplete="off" :disabled="gesperrt"
            @update:modelValue="benutzerGeaendert = true" />
        </div>
        <div class="field">
          <label for="schema-password">Kennwort des Datenbankbenutzers</label>
          <Password id="schema-password" v-model="anlage.schemaKennwort" :feedback="false" toggleMask autocomplete="new-password"
            :disabled="gesperrt" inputClass="w-full" />
        </div>
        <div class="field">
          <label for="admin-password">Kennwort für den SVWS-Benutzer „Admin“</label>
          <Password id="admin-password" v-model="anlage.adminKennwort" :feedback="false" toggleMask autocomplete="new-password"
            :disabled="gesperrt" inputClass="w-full" />
          <small>Ohne Angabe hat „Admin“ im neuen Schema kein Kennwort.</small>
        </div>

        <ul v-if="eingabeFehler.length > 0 && eingabeBeruehrt" class="fehlerliste">
          <li v-for="f in eingabeFehler" :key="f">{{ f }}</li>
        </ul>

        <div class="aktionen">
          <Button
            type="submit"
            label="Schema anlegen"
            icon="pi pi-database"
            :loading="store.laeuft && !store.angelegtesSchema"
            :disabled="gesperrt || eingabeFehler.length > 0"
          />
        </div>
      </form>

      <ol v-if="store.schritte.some(s => s.status !== 'offen')" class="schritte">
        <li v-for="s in store.schritte" :key="s.id" :class="`status-${s.status}`">
          <i :class="symbol(s.status)" />
          <div>
            <div>{{ s.titel }}</div>
            <div v-if="s.meldung" class="schritt-meldung">{{ s.meldung }}</div>
          </div>
        </li>
      </ol>

      <details v-if="store.serverLog.length > 0" class="protokoll">
        <summary>Protokoll des Servers ({{ store.serverLog.length }} Zeilen)</summary>
        <pre>{{ store.serverLog.join('\n') }}</pre>
      </details>
    </section>

    <!-- 2: Ordner mit CSV-Dateien und Import -->
    <section class="abschnitt" :class="{ inaktiv: !angemeldet }">
      <h3><span class="nr">2</span> Ordner mit den CSV-Dateien wählen und importieren</h3>
      <div class="aktionen">
        <input ref="ordnerInput" type="file" webkitdirectory multiple class="versteckt" @change="ordnerGewaehlt" />
        <Button label="Ordner wählen" icon="pi pi-folder-open" severity="secondary" :disabled="!angemeldet || store.laeuft"
          @click="ordnerInput?.click()" />
        <span v-if="!angemeldet" class="hinweis">Zuerst das Schema anlegen.</span>
        <span v-else-if="store.ordnerName" class="hinweis">
          {{ store.ordnerName }}: {{ store.anzahlGefunden }} von {{ store.dateien.length }} Dateien gefunden
        </span>
      </div>

      <table v-if="store.dateien.length > 0" class="dateien">
        <thead>
          <tr>
            <th />
            <th>Datei</th>
            <th>Inhalt</th>
            <th class="zahl">Zeilen</th>
            <th class="zahl" title="Angelegt">Neu</th>
            <th class="zahl" title="Geändert">Geändert</th>
            <th class="zahl" title="Bereits vorhanden oder übersprungen">Vorhanden</th>
            <th class="zahl">Fehler</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="d in store.dateien" :key="d.pfad">
            <tr :class="{ fehlt: !d.datei }">
              <td><i :class="zeilenSymbol(d.pfad, !!d.datei, d.pflicht)" /></td>
              <td><code>{{ d.pfad }}</code><span v-if="d.pflicht"> *</span></td>
              <td>{{ d.titel }}</td>
              <td class="zahl">{{ d.zeilen ?? '' }}</td>
              <td class="zahl">{{ ergebnis(d.pfad)?.angelegt ?? '' }}</td>
              <td class="zahl">{{ ergebnis(d.pfad)?.geaendert || '' }}</td>
              <td class="zahl">{{ ergebnis(d.pfad)?.vorhanden || '' }}</td>
              <td class="zahl" :class="{ fehlerzahl: (ergebnis(d.pfad)?.fehler ?? 0) > 0 }">{{ ergebnis(d.pfad)?.fehler || '' }}</td>
            </tr>
            <tr v-if="meldungen(d.pfad).length > 0" class="meldungen">
              <td />
              <td colspan="7">
                <ul><li v-for="m in meldungen(d.pfad)" :key="m">{{ m }}</li></ul>
              </td>
            </tr>
          </template>
        </tbody>
      </table>

      <Message v-if="store.fehlendePflichtdateien.length > 0" severity="warn" :closable="false">
        Es fehlen Pflichtdateien (*): {{ store.fehlendePflichtdateien.map(d => d.pfad).join(', ') }}
      </Message>
      <Message v-if="store.unbekannteDateien.length > 0" severity="secondary" :closable="false">
        Nicht zugeordnet und nicht übernommen: {{ store.unbekannteDateien.join(', ') }}
      </Message>
      <Message v-if="store.importFehler" severity="error" :closable="false">{{ store.importFehler }}</Message>

      <div v-if="store.dateien.length > 0" class="aktionen">
        <Button
          :label="importGestartet ? 'Import erneut starten' : 'Alle Dateien importieren'"
          :icon="importGestartet ? 'pi pi-refresh' : 'pi pi-upload'"
          :severity="store.importFertig ? 'secondary' : undefined"
          :loading="store.laeuft && !!store.angelegtesSchema"
          :disabled="!store.importBereit || store.laeuft"
          @click="store.importieren()"
        />
        <Button v-if="store.importFertig" label="Weiter in SVWS-Import" icon="pi pi-arrow-right"
          @click="router.push({ name: auth.startRoute })" />
        <span v-if="importZusammenfassung" class="hinweis" :class="{ fehler: importGesamtStatus === 'fehler' }">
          {{ importZusammenfassung }}
        </span>
      </div>
      <span v-if="store.importFertig" class="hinweis">
        Fehlerhafte Zeilen stehen in den einzelnen Import-Bereichen zur Nacharbeit bereit. Nach einer Korrektur der Dateien
        lässt sich der Import wiederholen: Was schon angelegt ist, zählt als „Vorhanden“ und entsteht nicht doppelt.
      </span>
    </section>

    <RootZugangDialog v-model:visible="rootDialog" :schema="anlage.schema.trim()" @bestaetigt="schemaAnlegen" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Password from 'primevue/password'
import RootZugangDialog from '@/components/statistik/RootZugangDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useStatistikImportStore } from '@/stores/statistikImport'
import { pruefeSchemaAnlage, type BenutzerKennwort, type SchemaAnlage, type SchrittStatus } from '@/models/StatistikImport'

const router = useRouter()
const auth = useAuthStore()
const store = useStatistikImportStore()

// Die Kennwörter bleiben in dieser Komponente und werden nach dem Vorgang geleert
const anlage = reactive<SchemaAnlage>({ schulnummer: '', schema: '', schemaBenutzer: '', schemaKennwort: '', adminKennwort: '' })
const schemaVonHand = ref(false)
const benutzerGeaendert = ref(false)
const rootDialog = ref(false)
const ordnerInput = ref<HTMLInputElement | null>(null)

const eingabeFehler = computed(() => pruefeSchemaAnlage(anlage))
const eingabeBeruehrt = computed(() => Object.values(anlage).some(v => v !== ''))
/** Nach dem Anlegen gehört die Ansicht zum neuen Schema; ein zweites Anlegen gibt es nicht */
const gesperrt = computed(() => store.laeuft || store.angelegtesSchema !== null)
/** Ordner und Import erst nach Anlage und Anmeldung am neuen Schema */
const angemeldet = computed(() => store.angelegtesSchema !== null && auth.isConnected && auth.schema === store.angelegtesSchema)
const importGestartet = computed(() => Object.keys(store.importStatus).length > 0)

const serverName = computed(() => {
  try {
    return new URL(store.serverUrl).host
  } catch {
    return store.serverUrl
  }
})

onMounted(() => {
  // Ohne Server aus dem Anmeldeformular (z. B. nach Neuladen) zurück zur Anmeldung
  if (!store.serverUrl) router.replace({ name: 'connect' })
})

function zurAnmeldung(): void {
  // Die Anmeldung als „Admin“ am neuen Schema gehört nur zu dieser Ansicht
  if (auth.isConnected) auth.disconnect()
  router.push({ name: 'connect' })
}

/** Schlägt Schema- und Benutzernamen aus der Schulnummer vor, solange sie nicht von Hand geändert wurden */
function schlageSchemaVor(): void {
  if (schemaVonHand.value) return
  const nr = anlage.schulnummer.trim()
  anlage.schema = /^\d{6}$/.test(nr) ? `schule_${nr}` : ''
  if (!benutzerGeaendert.value) anlage.schemaBenutzer = anlage.schema
}

function schemaGeaendert(): void {
  schemaVonHand.value = anlage.schema !== ''
  if (!benutzerGeaendert.value) anlage.schemaBenutzer = anlage.schema
}

function rootAbfragen(): void {
  if (eingabeFehler.value.length === 0 && !gesperrt.value) rootDialog.value = true
}

async function schemaAnlegen(root: BenutzerKennwort): Promise<void> {
  try {
    await store.schemaAnlegen({ ...anlage }, root)
  } finally {
    root.password = ''
    // Nach der Anmeldung am neuen Schema werden die Kennwörter nicht mehr gebraucht
    if (store.angelegtesSchema) {
      anlage.schemaKennwort = ''
      anlage.adminKennwort = ''
    }
  }
}

async function ordnerGewaehlt(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  await store.ordnerEinlesen(Array.from(input.files ?? []))
  input.value = ''
}

function ergebnis(pfad: string) {
  return store.importStatus[pfad]?.ergebnis
}

function meldungen(pfad: string): string[] {
  const s = store.importStatus[pfad]
  if (!s) return []
  return s.fehler ? [s.fehler] : (s.ergebnis?.meldungen ?? [])
}

function zeilenSymbol(pfad: string, gefunden: boolean, pflicht: boolean): string {
  const s = store.importStatus[pfad]
  if (s) return symbol(s.status)
  if (gefunden) return 'pi pi-file ok'
  return pflicht ? 'pi pi-times-circle fehler' : 'pi pi-minus-circle leer'
}

const importGesamtStatus = computed<SchrittStatus>(() => {
  const status = Object.values(store.importStatus).map(s => s.status)
  if (store.importFehler) return 'fehler'
  if (status.length === 0) return 'offen'
  if (status.some(s => s === 'laeuft' || s === 'offen')) return store.laeuft ? 'laeuft' : 'offen'
  return status.some(s => s === 'fehler') ? 'fehler' : 'ok'
})

const importZusammenfassung = computed(() => {
  const status = Object.values(store.importStatus)
  if (status.length === 0) return ''
  const fertig = status.filter(s => s.status === 'ok' || s.status === 'fehler').length
  const mitFehlern = status.filter(s => s.status === 'fehler').length
  const summe = (f: 'angelegt' | 'geaendert' | 'fehler') => status.reduce((n, s) => n + (s.ergebnis?.[f] ?? 0), 0)
  const teile = [`${fertig} von ${status.length} Dateien`, `${summe('angelegt')} angelegt`]
  if (summe('geaendert') > 0) teile.push(`${summe('geaendert')} geändert`)
  if (mitFehlern > 0) teile.push(`${mitFehlern} Dateien mit Fehlern`)
  return teile.join(' · ')
})

function symbol(status: SchrittStatus): string {
  return {
    offen: 'pi pi-circle',
    laeuft: 'pi pi-spin pi-spinner',
    ok: 'pi pi-check-circle ok',
    fehler: 'pi pi-exclamation-circle fehler',
    uebersprungen: 'pi pi-minus-circle leer',
  }[status]
}
</script>

<style scoped>
.statistik-import {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem 1.5rem 1.5rem;
  max-width: 1200px;
  margin: 0 auto;
}

.kopf {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

h2 {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 600;
  color: var(--p-primary-color);
}

.untertitel,
.hinweis,
.field small {
  color: var(--p-text-muted-color);
}

.abschnitt {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--p-content-border-color);
  border-radius: 10px;
  background: var(--p-content-background);
}

h3 {
  margin: 0;
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.nr {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.7rem;
  height: 1.7rem;
  border-radius: 50%;
  background: var(--p-primary-color);
  color: var(--p-primary-contrast-color);
  font-size: 0.95rem;
}

.formular {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 0.75rem 1rem;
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

.field :deep(.p-password),
.field :deep(.p-password input),
.w-full {
  width: 100%;
}

.fehlerliste {
  grid-column: 1 / -1;
  margin: 0;
  padding-left: 1.2rem;
  color: var(--p-red-500);
  font-size: 0.9rem;
}

.aktionen {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.inaktiv h3 {
  color: var(--p-text-muted-color);
}

.versteckt {
  display: none;
}

.schritte {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.schritte li {
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
}

.schritte li > i {
  margin-top: 0.2rem;
}

.schritt-meldung {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

.status-fehler .schritt-meldung {
  color: var(--p-red-500);
}

.ok {
  color: var(--p-green-500);
}

.fehler,
.fehlerzahl {
  color: var(--p-red-500);
}

.leer,
.status-offen {
  color: var(--p-text-muted-color);
}

.protokoll pre {
  max-height: 300px;
  overflow: auto;
  padding: 0.75rem;
  background: var(--app-surface-subtle);
  border-radius: 6px;
  font-size: 0.8rem;
}

.dateien {
  border-collapse: collapse;
  width: 100%;
  font-size: 0.95rem;
}

.dateien th,
.dateien td {
  text-align: left;
  padding: 0.35rem 0.6rem;
  border-bottom: 1px solid var(--p-content-border-color);
}

.dateien th {
  background: var(--app-surface-subtle);
}

.dateien .zahl {
  text-align: right;
}

.dateien tr.fehlt {
  color: var(--p-text-muted-color);
}

.dateien tr.meldungen td {
  border-bottom: 1px solid var(--p-content-border-color);
  padding-top: 0;
  font-size: 0.85rem;
  color: var(--p-red-500);
}

.dateien tr.meldungen ul {
  margin: 0;
  padding-left: 1.1rem;
}

.dateien tr:has(+ tr.meldungen) td {
  border-bottom: none;
}
</style>
