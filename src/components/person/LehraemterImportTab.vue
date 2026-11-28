<template>
  <PersonImportTab :store="store" person="lehrer" :parse="parseLehraemterCsv" :spalten="SPALTEN">
    <template #hinweis>
      CSV-Datei (z.&nbsp;B. <strong>lehrer-lehraemter.csv</strong>) mit <strong>Kürzel</strong> (oder
      <strong>Lehrer-ID</strong> bzw. <strong>Nachname</strong> und <strong>Vorname</strong>),
      <strong>Lehramt</strong> (Schlüssel), <strong>Art</strong> (Lehramt, Lehrbefähigung oder Fachrichtung),
      <strong>Schlüssel</strong> der Befähigung bzw. Fachrichtung und optional <strong>Anerkennung</strong> laden.
      Ein fehlendes Lehramt wird angelegt. Vorhandene Einträge werden nur beim Anerkennungsgrund geändert,
      sonst übersprungen.
    </template>
  </PersonImportTab>
</template>

<script setup lang="ts">
import PersonImportTab, { type PersonImportSpalte } from '@/components/person/PersonImportTab.vue'
import type { PersonImportTabStore } from '@/stores/personImport'
import { parseLehraemterCsv } from '@/utils/csvParser'

defineProps<{ store: PersonImportTabStore }>()

const SPALTEN: PersonImportSpalte[] = [
  { field: 'lehramt', headerName: 'Lehramt', width: 120 },
  { field: 'art', headerName: 'Art', width: 170 },
  { field: 'schluessel', headerName: 'Schlüssel', width: 130 },
  { field: 'anerkennung', headerName: 'Anerkennung', width: 140, flex: 1 },
]
</script>
