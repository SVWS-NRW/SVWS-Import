<template>
  <PersonImportTab :store="store" person="lehrer" :parse="parseLehrerEintraegeCsv" :spalten="SPALTEN">
    <template #hinweis>
      CSV-Datei (z.&nbsp;B. <strong>lehrer-stunden-funktionen.csv</strong>) mit <strong>Kürzel</strong> (oder
      <strong>Lehrer-ID</strong> bzw. <strong>Nachname</strong> und <strong>Vorname</strong>),
      <strong>Schuljahr</strong>, <strong>Abschnitt</strong>, <strong>Art</strong> (Anrechnung, Mehrleistung,
      Minderleistung oder Funktion), <strong>Grund</strong> (Schlüssel des Stundengrunds bzw. Bezeichnung der
      Funktion) und bei Stunden <strong>Anzahl</strong> laden. Gibt es zum Grund schon einen Eintrag, wird dessen
      Anzahl überschrieben; vorhandene Funktionen werden übersprungen. Fehlende Abschnittsdaten werden angelegt.
    </template>
  </PersonImportTab>
</template>

<script setup lang="ts">
import PersonImportTab, { type PersonImportSpalte } from '@/components/person/PersonImportTab.vue'
import type { PersonImportTabStore } from '@/stores/personImport'
import { parseLehrerEintraegeCsv } from '@/utils/csvParser'

defineProps<{ store: PersonImportTabStore }>()

const SPALTEN: PersonImportSpalte[] = [
  { field: 'schuljahr', headerName: 'Schuljahr', width: 110 },
  { field: 'abschnitt', headerName: 'Abschnitt', width: 110 },
  { field: 'art', headerName: 'Art', width: 150 },
  { field: 'grund', headerName: 'Grund / Funktion', width: 200, flex: 1 },
  { field: 'idFunktion', headerName: 'ID Funktion', width: 130, nurWennGefuellt: true },
  { field: 'anzahl', headerName: 'Anzahl', width: 100 },
]
</script>
