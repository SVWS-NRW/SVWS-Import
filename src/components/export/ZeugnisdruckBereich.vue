<template>
  <div class="bereich">
    <p class="hinweis">
      Je Klasse entsteht eine Steuerdatei (CSV) mit einer Zeile je Schülerin bzw. Schüler. Die Klassenleitung
      verbindet sie in Word unter <em>Sendungen › Empfänger auswählen</em> mit ihrer Zeugnisvorlage.
    </p>

    <div class="optionen">
      <label for="zd-abschnitt">Schuljahresabschnitt</label>
      <Select
        v-model="abschnittId"
        inputId="zd-abschnitt"
        :options="schuleStore.abschnitteOptions"
        optionLabel="label"
        optionValue="id"
        placeholder="Abschnitt wählen"
        size="small"
        :disabled="erzeugt"
      />

      <label for="zd-status">Schülerstatus</label>
      <MultiSelect
        v-model="statusAuswahl"
        inputId="zd-status"
        :options="STATUS_OPTIONEN"
        optionLabel="label"
        optionValue="value"
        placeholder="Status wählen"
        size="small"
      />

      <label for="zd-schulleiter">Schulleiter/in</label>
      <InputText id="zd-schulleiter" v-model="schulleiter" placeholder="Name wie auf dem Zeugnis" size="small" />

      <label for="zd-wiederbeginn">Wiederbeginn des Unterrichts</label>
      <InputText id="zd-wiederbeginn" v-model="wiederbeginn" placeholder="z. B. 08.02.2027, 08:00 Uhr" size="small" />

      <label for="zd-noten">Noten</label>
      <Select
        v-model="notenFormat"
        inputId="zd-noten"
        :options="NOTEN_OPTIONEN"
        optionLabel="label"
        optionValue="value"
        size="small"
      />
    </div>

    <div class="abschnitt-kopf">
      <h3>Beispielvorlage Grundschule, Klasse 1 und 2</h3>
    </div>
    <p class="hinweis">
      Textzeugnis als Hülle zum Anpassen, kein amtlich geprüftes Formular. Wählen Sie dafür unten
      <em>Fachbezogene Bemerkung</em> aus. Die Beispieldaten sind erfunden und dienen zum Ausprobieren.
    </p>
    <div class="vorlagen">
      <Button
        v-for="v in VORLAGEN"
        :key="v.datei"
        as="a"
        :href="v.url"
        :download="v.datei"
        :label="v.label"
        :icon="v.icon"
        severity="secondary"
        outlined
        size="small"
      />
    </div>

    <div class="abschnitt-kopf">
      <h3>Angaben je Fach</h3>
    </div>
    <div class="fach-spalten">
      <label v-for="s in FACH_SPALTEN" :key="s.key" class="feld">
        <Checkbox v-model="fachSpalten" :value="s.key" />
        <span>{{ s.label }}</span>
      </label>
    </div>
    <label class="feld">
      <Checkbox v-model="nurAufZeugnis" binary />
      <span>Nur Fächer, die auf dem Zeugnis erscheinen</span>
    </label>

    <div class="abschnitt-kopf">
      <h3>
        Klassen
        <span v-if="klassen.length > 0" class="anzahl">{{ auswahl.length }} von {{ klassen.length }} ausgewählt</span>
      </h3>
    </div>
    <DataTable
      v-model:selection="auswahl"
      :value="zeilen"
      dataKey="id"
      :loading="listeLaedt"
      size="small"
      scrollable
      scrollHeight="24rem"
    >
      <Column selectionMode="multiple" style="width: 3rem; flex: none" />
      <Column field="kuerzel" header="Klasse" sortable />
      <Column field="klassenleitung" header="Klassenleitung" sortable />
      <Column field="anzahl" header="Schüler" sortable />
      <template #empty>Keine Klassen in diesem Schuljahresabschnitt.</template>
    </DataTable>

    <div class="aktionen">
      <Button
        :label="auswahl.length === 1 ? '1 Steuerdatei erzeugen' : `${auswahl.length} Steuerdateien erzeugen`"
        icon="pi pi-download"
        size="small"
        :loading="erzeugt"
        :disabled="auswahl.length === 0 || statusAuswahl.length === 0 || listeLaedt"
        @click="erzeuge"
      />
      <template v-if="erzeugt">
        <span class="fortschritt">{{ fortschrittText }}</span>
        <ProgressBar :value="prozent" style="height: 6px; flex: 1" />
      </template>
    </div>

    <Message v-if="erfolg" severity="success" :closable="true" @close="erfolg = ''">{{ erfolg }}</Message>
    <Message v-if="hinweise.length > 0" severity="warn" :closable="true" @close="hinweise = []">
      <ul class="meldungen">
        <li v-for="h in hinweise" :key="h">{{ h }}</li>
      </ul>
    </Message>
    <Message v-if="fehler.length > 0" severity="error" :closable="true" @close="fehler = []">
      <ul class="meldungen">
        <li v-for="f in fehler" :key="f">{{ f }}</li>
      </ul>
    </Message>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import ProgressBar from 'primevue/progressbar'
import Select from 'primevue/select'
import {
  FACH_SPALTEN, baueSteuerdatei, steuerdateiText,
  type FachSpalte, type NotenFormat, type ZeugnisKlasse, type ZeugnisOptionen,
} from '@/models/Zeugnisdruck'
import {
  fetchLehrerKuerzel, fetchZeugnisKlassen, ladeZeugnisKataloge, ladeZeugnisLehrer, ladeZeugnisSchueler,
} from '@/services/zeugnisdruckService'
import { toAppError } from '@/services/errorService'
import { useSchuleStore } from '@/stores/schule'
import { exportText } from '@/utils/exportUtils'
// ?inline: als Data-URL im Programm enthalten, damit der Download auch ohne Webserver (file://, Desktop-App) geht
import vorlageDocx from '../../../examples/zeugnisdruck/Grundschule_Zeugnis_Klasse_1-2.docx?inline'
import vorlageOdt from '../../../examples/zeugnisdruck/Grundschule_Zeugnis_Klasse_1-2.odt?inline'
import beispieldaten from '../../../examples/zeugnisdruck/Zeugnisdaten.csv?inline'
import anleitung from '../../../examples/zeugnisdruck/Anleitung_Zeugnisdruck.pdf?inline'

const VORLAGEN = [
  { label: 'Anleitung für Word und LibreOffice (PDF)', icon: 'pi pi-file-pdf', url: anleitung, datei: 'Anleitung_Zeugnisdruck.pdf' },
  { label: 'Word-Vorlage (DOCX)', icon: 'pi pi-file-word', url: vorlageDocx, datei: 'Grundschule_Zeugnis_Klasse_1-2.docx' },
  { label: 'LibreOffice-Vorlage (ODT)', icon: 'pi pi-file', url: vorlageOdt, datei: 'Grundschule_Zeugnis_Klasse_1-2.odt' },
  // Der Name muss bleiben: Die ODT-Vorlage erwartet die Tabelle „Zeugnisdaten“
  { label: 'Beispieldaten (CSV)', icon: 'pi pi-table', url: beispieldaten, datei: 'Zeugnisdaten.csv' },
]

const STATUS_OPTIONEN = [
  { value: 2, label: 'Aktiv' },
  { value: 3, label: 'Beurlaubt' },
  { value: 6, label: 'Extern' },
  { value: 8, label: 'Abschluss' },
  { value: 9, label: 'Abgang' },
]

const NOTEN_OPTIONEN: { value: NotenFormat; label: string }[] = [
  { value: 'klartext', label: 'Klartext (gut)' },
  { value: 'kuerzel', label: 'Notenkürzel (2+)' },
  { value: 'punkte', label: 'Notenpunkte (12)' },
]

const schuleStore = useSchuleStore()

const abschnittId = ref<number | null>(schuleStore.aktuellerAbschnittId)
const statusAuswahl = ref<number[]>([2])
const schulleiter = ref('')
const wiederbeginn = ref('')
const notenFormat = ref<NotenFormat>('klartext')
// Grundschulzeugnisse bestehen vor allem aus Texten, deshalb dort zusätzlich die Fachbemerkung
const fachSpalten = ref<FachSpalte[]>(
  schuleStore.schulform === 'G' ? ['ZeugnisBez', 'Note', 'FachBemerkung'] : ['ZeugnisBez', 'Note'])
const nurAufZeugnis = ref(true)

const klassen = ref<ZeugnisKlasse[]>([])
const lehrerKuerzel = ref(new Map<number, string>())
const auswahl = ref<{ id: number }[]>([])
const listeLaedt = ref(false)

const erzeugt = ref(false)
const fortschrittText = ref('')
const erledigt = ref(0)
const gesamt = ref(0)
const erfolg = ref('')
const hinweise = ref<string[]>([])
const fehler = ref<string[]>([])

const prozent = computed(() => (gesamt.value ? Math.round((erledigt.value / gesamt.value) * 100) : 0))

const zeilen = computed(() => klassen.value.map(k => ({
  id: k.id,
  kuerzel: k.kuerzel ?? `ID ${k.id}`,
  klassenleitung: k.klassenLeitungen.map(id => lehrerKuerzel.value.get(id) ?? `ID ${id}`).join(', '),
  anzahl: k.schueler.filter(s => statusAuswahl.value.includes(s.status)).length,
})))

watch(abschnittId, ladeKlassen, { immediate: true })

if (!schuleStore.loaded) {
  schuleStore.fetch().then(() => { abschnittId.value ??= schuleStore.aktuellerAbschnittId })
}

async function ladeKlassen(): Promise<void> {
  const id = abschnittId.value
  klassen.value = []
  auswahl.value = []
  erfolg.value = ''
  hinweise.value = []
  fehler.value = []
  if (id === null) return
  listeLaedt.value = true
  try {
    const [liste, kuerzel] = await Promise.all([fetchZeugnisKlassen(id), fetchLehrerKuerzel()])
    // Inzwischen kann ein anderer Abschnitt gewählt worden sein
    if (id !== abschnittId.value) return
    klassen.value = liste
    lehrerKuerzel.value = kuerzel
  } catch (e) {
    if (id === abschnittId.value) fehler.value = [`Klassen: ${toAppError(e).messageUser}`]
  } finally {
    if (id === abschnittId.value) listeLaedt.value = false
  }
}

/** Zeichen, die in Dateinamen nicht erlaubt sind, ersetzen */
const dateiTeil = (text: string) => text.replace(/[\\/:*?"<>|\s]+/g, '_')

const meldung = (e: unknown) => (e instanceof Error && !('response' in e) ? e.message : toAppError(e).messageUser)

async function erzeuge(): Promise<void> {
  const abschnitt = abschnittId.value !== null ? schuleStore.abschnittForId(abschnittId.value) : undefined
  if (!abschnitt) return
  erfolg.value = ''
  hinweise.value = []
  fehler.value = []

  const ids = new Set(auswahl.value.map(z => z.id))
  const gewaehlt = klassen.value
    .filter(k => ids.has(k.id))
    .map(k => ({ klasse: k, mitglieder: k.schueler.filter(s => statusAuswahl.value.includes(s.status)) }))
  const optionen: ZeugnisOptionen = {
    fachSpalten: [...fachSpalten.value],
    notenFormat: notenFormat.value,
    nurAufZeugnis: nurAufZeugnis.value,
    schulleiter: schulleiter.value.trim(),
    wiederbeginn: wiederbeginn.value.trim(),
  }
  const alleKlassen = klassen.value

  erzeugt.value = true
  erledigt.value = 0
  gesamt.value = gewaehlt.reduce((n, g) => n + g.mitglieder.length, 0)
  fortschrittText.value = 'Lade Kataloge…'
  let dateien = 0
  try {
    const kataloge = await ladeZeugnisKataloge(abschnitt)
    if (!kataloge.lernstandsberichte) {
      hinweise.value.push('Die Angabe „Lernstandsbericht“ konnte nicht geladen werden; die Spalte bleibt leer.')
    }

    for (const { klasse, mitglieder } of gewaehlt) {
      const name = klasse.kuerzel ?? `ID ${klasse.id}`
      fortschrittText.value = `Klasse ${name} (${erledigt.value} von ${gesamt.value} Schülern)…`
      if (mitglieder.length === 0) {
        hinweise.value.push(`Klasse ${name}: keine Schüler mit dem gewählten Status – keine Datei erzeugt.`)
        continue
      }
      try {
        const { schueler, ohneLernabschnitt } = await ladeZeugnisSchueler(mitglieder, abschnitt.id, () => {
          erledigt.value++
          fortschrittText.value = `Klasse ${name} (${erledigt.value} von ${gesamt.value} Schülern)…`
        })
        if (ohneLernabschnitt.length > 0) {
          hinweise.value.push(`Klasse ${name}: ohne Lernabschnitt und daher nicht enthalten: ${ohneLernabschnitt.join('; ')}`)
        }
        if (schueler.length === 0) continue
        await ladeZeugnisLehrer(
          [...klasse.klassenLeitungen, ...schueler.flatMap(s => s.lernabschnitt.sonderpaedagogeID ?? [])],
          kataloge.lehrer,
        )
        if (klasse.klassenLeitungen.length === 0) {
          hinweise.value.push(`Klasse ${name}: Es ist keine Klassenleitung eingetragen.`)
        }
        const steuerdatei = baueSteuerdatei(schueler, klasse, alleKlassen, kataloge, optionen)
        // Kurze Pause, damit der Browser mehrere Downloads nacheinander annimmt
        if (dateien > 0) await new Promise(r => setTimeout(r, 300))
        const leitung = lehrerKuerzel.value.get(klasse.klassenLeitungen[0])
        const teile = ['Zeugnis', name, ...(leitung ? [leitung] : []), `${abschnitt.schuljahr}-${abschnitt.abschnitt}`]
        exportText(steuerdateiText(steuerdatei), `${teile.map(dateiTeil).join('_')}.csv`)
        dateien++
      } catch (e) {
        fehler.value.push(`Klasse ${name}: keine Datei erzeugt – ${meldung(e)}`)
      }
    }
    if (dateien > 0) {
      erfolg.value = dateien === 1 ? '1 Steuerdatei erzeugt.' : `${dateien} Steuerdateien erzeugt.`
    }
  } catch (e) {
    fehler.value.push(meldung(e))
  } finally {
    erzeugt.value = false
  }
}
</script>

<style scoped>
.bereich {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.hinweis {
  margin: 0;
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.optionen {
  display: grid;
  grid-template-columns: max-content minmax(0, 22rem);
  align-items: center;
  gap: 0.5rem 1rem;
  font-size: 0.9rem;
}

.abschnitt-kopf h3 {
  margin: 0.5rem 0 0;
  font-size: 1rem;
}

.anzahl {
  margin-left: 0.5rem;
  font-size: 0.8rem;
  font-weight: normal;
  color: var(--p-text-muted-color);
}

.vorlagen {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.vorlagen a {
  text-decoration: none;
}

.fach-spalten {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 0.4rem 1rem;
}

.feld {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.aktionen {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.fortschritt {
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
}

.meldungen {
  margin: 0;
  padding-left: 1.1rem;
}
</style>
