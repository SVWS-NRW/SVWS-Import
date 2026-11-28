<template>
  <Dialog
    :visible="true"
    modal
    header="Betriebe prüfen"
    :style="{ width: '960px' }"
    @update:visible="emit('cancel')"
  >
    <p class="intro">
      Diese Betriebe aus der Datei lassen sich nicht eindeutig zuordnen. Entscheiden Sie für jeden einzeln.
      Vergleichen Sie vor dem Anlegen die vorgeschlagenen Betriebe, besonders bei gleicher Telefonnummer.
      Kein Vorschlag wird ohne Ihre Entscheidung übernommen. Bei „Vorhandenem Betrieb zuordnen“ ist der ähnlichste
      vorausgewählt.
    </p>

    <div class="liste">
      <div v-for="eintrag in eintraege" :key="eintrag.neu.schluessel" class="betrieb">
        <div class="betrieb-datei">
          <strong>{{ eintrag.neu.angaben.name }}</strong>
          <span v-if="eintrag.anschrift">{{ eintrag.anschrift }}</span>
          <span v-if="eintrag.neu.angaben.telefon">Tel. {{ eintrag.neu.angaben.telefon }}</span>
          <small>{{ eintrag.neu.anzahl }} {{ eintrag.neu.anzahl === 1 ? 'Zeile' : 'Zeilen' }}</small>
          <small v-if="eintrag.neu.abweichungen.length > 0" class="achtung">
            Die Zeilen unterscheiden sich bei: {{ eintrag.neu.abweichungen.join(', ') }}. Angezeigt wird die erste Angabe.
          </small>
        </div>

        <div class="betrieb-wahl">
          <small v-if="eintrag.neu.idGleicherName !== null" class="achtung">
            Im Katalog gibt es diesen Namen mit einer anderen PLZ. Ein zweiter Betrieb mit gleichem Namen ist nicht
            möglich; für eine andere Filiale ändern Sie den Namen in der Tabelle.
          </small>
          <Select
            v-model="auswahl[eintrag.neu.schluessel].typ"
            :options="typOptionen(eintrag)"
            optionLabel="label"
            optionValue="value"
            optionDisabled="disabled"
            size="small"
            @update:modelValue="waehleVorschlagVor(eintrag)"
          />

          <template v-if="auswahl[eintrag.neu.schluessel].typ === 'zuordnen'">
            <Select
              v-model="auswahl[eintrag.neu.schluessel].id"
              :options="eintrag.optionen"
              optionLabel="label"
              optionValue="id"
              optionGroupLabel="gruppe"
              optionGroupChildren="eintraege"
              placeholder="Betrieb wählen"
              filter
              size="small"
            >
              <template #option="{ option }">
                <div class="option">
                  <span>{{ option.label }}</span>
                  <small>{{ option.details }}</small>
                  <small v-if="option.gruende" class="gruende">{{ option.gruende }}</small>
                </div>
              </template>
            </Select>
          </template>

          <Select
            v-if="auswahl[eintrag.neu.schluessel].typ === 'wie'"
            v-model="auswahl[eintrag.neu.schluessel].wie"
            :options="wieOptionen(eintrag)"
            optionLabel="label"
            optionValue="schluessel"
            placeholder="Neu anzulegenden Betrieb wählen"
            size="small"
          />

          <!-- Vorschläge bleiben sichtbar, bis zugeordnet wird -->
          <template v-if="auswahl[eintrag.neu.schluessel].typ !== 'zuordnen'">
            <div v-if="eintrag.vorschlaege.length > 0" class="vorschlaege">
              <small class="achtung">Ähnliche Betriebe im Katalog:</small>
              <div v-for="v in eintrag.vorschlaege.slice(0, 3)" :key="v.id" class="vorschlag">
                <div class="option">
                  <span>{{ v.label }}</span>
                  <small>{{ v.details }}</small>
                  <small class="gruende">{{ v.gruende }}</small>
                </div>
                <Button label="Zuordnen" size="small" severity="secondary" outlined @click="ordneZu(eintrag.neu.schluessel, v.id)" />
              </div>
            </div>
          </template>
          <div v-if="eintrag.aehnlicheNeue.length > 0 && auswahl[eintrag.neu.schluessel].typ !== 'zuordnen'" class="vorschlaege">
            <small class="achtung">Ähnlich in dieser Datei:</small>
            <div v-for="a in eintrag.aehnlicheNeue" :key="a.schluessel" class="vorschlag">
              <div class="option">
                <span>{{ a.name }}</span>
                <small class="gruende">{{ a.gruende }}</small>
                <small v-if="dateiAktion(eintrag, a.schluessel)?.hinweis">{{ dateiAktion(eintrag, a.schluessel)?.hinweis }}</small>
              </div>
              <small v-if="istZugeordnet(eintrag, a.schluessel)" class="gedaempft">✔ Zugeordnet</small>
              <Button
                v-else-if="dateiAktion(eintrag, a.schluessel)"
                label="Zuordnen"
                size="small"
                severity="secondary"
                outlined
                @click="dateiAktion(eintrag, a.schluessel)?.ausfuehren()"
              />
            </div>
          </div>
          <small v-if="eintrag.anlageFehler.length > 0 && eintrag.neu.idGleicherName === null" class="gedaempft">
            Anlegen nicht möglich: {{ eintrag.anlageFehler.join(', ') }}
          </small>
        </div>
      </div>
    </div>

    <template #footer>
      <small v-if="!vollstaendig" class="achtung">Bitte die begonnenen Auswahlen vervollständigen.</small>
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
import type { BetriebDetails } from '@/models/Betriebe'
import type { NeuerBetrieb, BetriebEntscheidung } from '@/models/SchuelerBetrieb'
import { vergleicheBetriebe } from '@/utils/betriebAehnlichkeit'
import {
  alsVergleichsBetrieb,
  angabenAlsVergleichsBetrieb,
  anlageFehler,
  type SchuelerBetriebKataloge,
} from '@/utils/schuelerBetriebPruefung'

type Typ = 'offen' | 'zuordnen' | 'anlegen' | 'wie'

interface Option {
  id: number
  label: string
  details: string
  gruende: string
}

const props = defineProps<{
  neue: NeuerBetrieb[]
  betriebe: BetriebDetails[]
  kataloge: SchuelerBetriebKataloge
  entscheidungen: Map<string, BetriebEntscheidung>
}>()

const emit = defineEmits<{
  confirm: [entscheidungen: Map<string, BetriebEntscheidung>]
  cancel: []
}>()

const anschrift = (strasse?: string | null, hausnummer?: string | null, plz?: string | null, ort?: string | null) =>
  [[strasse, hausnummer], [plz, ort]].map(teil => teil.filter(Boolean).join(' ')).filter(Boolean).join(', ')

function alsOption(b: BetriebDetails, gruende = ''): Option {
  const ort = b.idOrt ? props.kataloge.ortNachId.get(b.idOrt) : undefined
  const details = [
    anschrift(b.strasse, `${b.hausnummer ?? ''}${b.hausnummerZusatz ?? ''}`, ort?.plz, ort?.ortsname),
    b.telefon1 ? `Tel. ${b.telefon1}` : '',
    `ID ${b.id}`,
  ].filter(Boolean).join(' · ')
  return { id: b.id, label: [b.name, b.nameZusatz].filter(Boolean).join(' – ') || `ID ${b.id}`, details, gruende }
}

// Katalog und Datei ändern sich nicht, solange der Dialog offen ist
const katalog = props.betriebe.map(b => ({ betrieb: b, vergleich: alsVergleichsBetrieb(b, props.kataloge) }))

const eintraege = props.neue.map(neu => {
  const vergleich = angabenAlsVergleichsBetrieb(neu.angaben)
  const treffer = katalog
    .flatMap(k => {
      const aehnlich = vergleicheBetriebe(vergleich, k.vergleich)
      const gleicherName = k.betrieb.id === neu.idGleicherName
      if (!aehnlich && !gleicherName) return []
      return [{ betrieb: k.betrieb, punkte: gleicherName ? Infinity : aehnlich!.punkte, gruende: aehnlich?.gruende.join(', ') ?? 'gleicher Name' }]
    })
    .sort((a, b) => b.punkte - a.punkte)
  const vorschlaege = treffer.map(t => alsOption(t.betrieb, t.gruende))
  const vorgeschlagen = new Set(vorschlaege.map(v => v.id))
  const optionen = [
    { gruppe: 'Vorschläge', eintraege: vorschlaege },
    { gruppe: 'Weitere Betriebe', eintraege: props.betriebe.filter(b => !vorgeschlagen.has(b.id)).map(b => alsOption(b)) },
  ].filter(g => g.eintraege.length > 0)

  const aehnlicheNeue = props.neue.flatMap(anderer => {
    if (anderer.schluessel === neu.schluessel || anderer.idGleicherName !== null || neu.idGleicherName !== null) return []
    const aehnlich = vergleicheBetriebe(vergleich, angabenAlsVergleichsBetrieb(anderer.angaben))
    return aehnlich ? [{ schluessel: anderer.schluessel, name: anderer.angaben.name, gruende: aehnlich.gruende.join(', '), punkte: aehnlich.punkte }] : []
  }).sort((a, b) => b.punkte - a.punkte)

  return {
    neu,
    anschrift: anschrift(neu.angaben.strasse, neu.angaben.hausnummer, neu.angaben.plz, neu.angaben.ort),
    vorschlaege,
    optionen,
    aehnlicheNeue,
    anlageFehler: anlageFehler(neu.angaben, props.kataloge),
  }
})

type Eintrag = (typeof eintraege)[number]

// Der Dialog wird bei jedem Öffnen neu erzeugt; frühere Entscheidungen werden vorbelegt
const auswahl = reactive<Record<string, { typ: Typ; id: number | null; wie: string | null }>>(
  Object.fromEntries(props.neue.map(neu => {
    const e = props.entscheidungen.get(neu.schluessel)
    return [neu.schluessel, {
      typ: e && e.typ !== 'angelegt' ? e.typ : 'offen',
      id: e?.typ === 'zuordnen' ? e.id : null,
      wie: e?.typ === 'wie' ? e.schluessel : null,
    }]
  })),
)

/** Zur Auswahl stehen die zum Anlegen gewählten Betriebe der Datei, ähnliche zuerst */
function wieOptionen(eintrag: Eintrag): { schluessel: string; label: string }[] {
  const rang = (schluessel: string) => {
    const i = eintrag.aehnlicheNeue.findIndex(a => a.schluessel === schluessel)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }
  return props.neue
    .filter(n => n.schluessel !== eintrag.neu.schluessel && auswahl[n.schluessel].typ === 'anlegen')
    .sort((a, b) => rang(a.schluessel) - rang(b.schluessel))
    .map(n => ({ schluessel: n.schluessel, label: n.angaben.name }))
}

function typOptionen(eintrag: Eintrag): { label: string; value: Typ; disabled?: boolean }[] {
  const gleicherName = eintrag.neu.idGleicherName !== null
  return [
    { label: 'Nicht importieren', value: 'offen' },
    { label: 'Vorhandenem Betrieb zuordnen', value: 'zuordnen', disabled: props.betriebe.length === 0 },
    { label: 'Neu im Katalog anlegen', value: 'anlegen', disabled: gleicherName || eintrag.anlageFehler.length > 0 },
    { label: 'Derselbe wie ein neuer Betrieb der Datei', value: 'wie', disabled: gleicherName || wieOptionen(eintrag).length === 0 },
  ]
}

/** Beim Wechsel der Entscheidung steht der ähnlichste Betrieb schon da; eine eigene Wahl bleibt erhalten */
function waehleVorschlagVor(eintrag: Eintrag): void {
  const a = auswahl[eintrag.neu.schluessel]
  if (a.typ === 'zuordnen' && a.id === null) a.id = eintrag.vorschlaege[0]?.id ?? null
  if (a.typ === 'wie') {
    const optionen = wieOptionen(eintrag)
    // Ohne Ähnlichkeit wird nichts vorausgewählt
    if (!optionen.some(o => o.schluessel === a.wie)) {
      a.wie = eintrag.aehnlicheNeue.find(n => optionen.some(o => o.schluessel === n.schluessel))?.schluessel ?? null
    }
  }
}

/**
 * Was „Zuordnen“ bei einem ähnlichen Betrieb der Datei bewirkt: Es folgt der Entscheidung, die für ihn
 * gilt. Ist noch nichts entschieden, wird er zum Anlegen vorgemerkt. null = nicht möglich.
 */
function dateiAktion(eintrag: Eintrag, anderer: string): { hinweis: string; ausfuehren: () => void } | null {
  const eigener = eintrag.neu.schluessel
  const ziel = eintraege.find(e => e.neu.schluessel === anderer)!
  const wahl = auswahl[anderer]
  if (wahl.typ === 'zuordnen') {
    const id = wahl.id
    if (id === null) return null
    const name = props.betriebe.find(b => b.id === id)?.name ?? `ID ${id}`
    return { hinweis: `Ordnet ebenfalls „${name}“ aus dem Katalog zu`, ausfuehren: () => ordneZu(eigener, id) }
  }
  // Ist der andere selbst „derselbe wie“ ein dritter, gilt dieser dritte
  const neuAnzulegen = wahl.typ === 'wie' ? wahl.wie : anderer
  if (neuAnzulegen === null || neuAnzulegen === eigener) return null
  if (wahl.typ === 'offen' && ziel.anlageFehler.length > 0) return null
  const name = props.neue.find(n => n.schluessel === neuAnzulegen)?.angaben.name ?? ''
  return {
    hinweis: wahl.typ === 'offen' ? `Merkt „${name}“ zum Anlegen vor` : `Beide werden als „${name}“ angelegt`,
    ausfuehren: () => {
      if (wahl.typ === 'offen') wahl.typ = 'anlegen'
      // Wer bisher auf diesen Eintrag verwies, verweist jetzt auf dasselbe Ziel
      for (const a of Object.values(auswahl)) if (a.typ === 'wie' && a.wie === eigener) a.wie = neuAnzulegen
      Object.assign(auswahl[eigener], { typ: 'wie', wie: neuAnzulegen })
    },
  }
}

function istZugeordnet(eintrag: Eintrag, anderer: string): boolean {
  const a = auswahl[eintrag.neu.schluessel]
  return a.typ === 'wie' && (a.wie === anderer || (auswahl[anderer].typ === 'wie' && auswahl[anderer].wie === a.wie))
}

function ordneZu(schluessel: string, id: number): void {
  Object.assign(auswahl[schluessel], { typ: 'zuordnen', id })
}

const vollstaendig = computed(() => eintraege.every(eintrag => {
  const a = auswahl[eintrag.neu.schluessel]
  if (a.typ === 'zuordnen') return a.id !== null
  // Das Ziel kann nachträglich umentschieden worden sein
  if (a.typ === 'wie') return wieOptionen(eintrag).some(o => o.schluessel === a.wie)
  return true
}))

function onConfirm(): void {
  if (!vollstaendig.value) return
  const ergebnis = new Map<string, BetriebEntscheidung>()
  for (const { neu } of eintraege) {
    const { typ, id, wie } = auswahl[neu.schluessel]
    if (typ === 'anlegen') ergebnis.set(neu.schluessel, { typ })
    else if (typ === 'zuordnen' && id !== null) ergebnis.set(neu.schluessel, { typ, id })
    else if (typ === 'wie' && wie !== null) ergebnis.set(neu.schluessel, { typ, schluessel: wie })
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

.liste {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.betrieb {
  display: grid;
  grid-template-columns: 1fr 1.6fr;
  gap: 1rem;
  align-items: start;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--p-content-border-color);
}

.betrieb-datei,
.option {
  display: flex;
  flex-direction: column;
  overflow-wrap: anywhere;
}

.betrieb-datei small,
.option small,
.gedaempft {
  color: var(--p-text-muted-color);
}

.betrieb-wahl,
.vorschlaege {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
}

.vorschlag {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.betrieb-datei small.achtung,
.achtung {
  color: var(--p-orange-500);
}

.option small.gruende {
  font-weight: 600;
}
</style>
