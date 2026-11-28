<template>
  <PersonImportTab :store="store" :person="person" :parse="parse" :spalten="spalten">
    <template #hinweis>
      CSV-Datei (z.&nbsp;B. <strong>{{ beispieldatei }}</strong>) mit den Spalten
      <template v-if="person === 'schueler'">
        <strong>Nachname</strong>, <strong>Vorname</strong>, <strong>Geburtsdatum</strong> (oder <strong>Schüler-ID</strong>),
      </template>
      <template v-else>
        <strong>Kürzel</strong> (oder <strong>Lehrer-ID</strong> bzw. <strong>Nachname</strong> und <strong>Vorname</strong>),
      </template>
      <strong>{{ eintragLabel }}</strong> (oder <strong>{{ idSpalten[0] }}</strong>), <strong>Abgefragt</strong>
      und <strong>Zugestimmt</strong> (J/N) laden.
      Leere Zellen ändern nichts. {{ hinweis }}
    </template>
  </PersonImportTab>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PersonImportTab, { type PersonImportSpalte } from '@/components/person/PersonImportTab.vue'
import type { PersonArt } from '@/models/PersonImport'
import type { PersonImportTabStore } from '@/stores/personImport'
import { parseZustimmungCsv } from '@/utils/csvParser'

const props = withDefaults(defineProps<{
  store: PersonImportTabStore
  person?: PersonArt
  /** Überschrift der Katalogspalte, z. B. „Einwilligungsart“ */
  eintragLabel: string
  /** Akzeptierte Spaltennamen der Katalogspalte in der Datei */
  eintragSpalten: string[]
  /** Akzeptierte Spaltennamen der ID-Spalte; der erste wird im Hinweistext genannt */
  idSpalten: string[]
  beispieldatei: string
  hinweis?: string
}>(), { person: 'schueler', hinweis: '' })

const parse = (file: File) => parseZustimmungCsv(file, props.person, props.eintragSpalten, props.idSpalten)

const spalten = computed<PersonImportSpalte[]>(() => [
  { field: 'eintragId', headerName: `ID ${props.eintragLabel}`, width: 180, nurWennGefuellt: true },
  { field: 'eintrag', headerName: props.eintragLabel, width: 220, flex: 1 },
  { field: 'abgefragt', headerName: 'Abgefragt', width: 120 },
  { field: 'zugestimmt', headerName: 'Zugestimmt', width: 130 },
])
</script>
