<template>
  <PersonImportTab :store="store" person="lehrer" :parse="parseLehrerPersonaldatenCsv" :spalten="SPALTEN">
    <template #hinweis>
      CSV-Datei (z.&nbsp;B. <strong>lehrer-personaldaten.csv</strong>) mit <strong>Kürzel</strong> (oder
      <strong>Lehrer-ID</strong> bzw. <strong>Nachname</strong> und <strong>Vorname</strong>) und mindestens einer
      der Spalten <strong>{{ SPALTENNAMEN }}</strong> laden. Auch eine Datei aus dem Lehrerexport passt.
      Geändert werden nur vorhandene Lehrkräfte; leere Zellen ändern nichts.
    </template>
  </PersonImportTab>
</template>

<script setup lang="ts">
import PersonImportTab, { type PersonImportSpalte } from '@/components/person/PersonImportTab.vue'
import { PERSONALDATEN_FELDER } from '@/models/PersonImport'
import type { useLehrerPersonaldatenStore } from '@/stores/lehrerPersonaldaten'
import { parseLehrerPersonaldatenCsv } from '@/utils/csvParser'

defineProps<{ store: ReturnType<typeof useLehrerPersonaldatenStore> }>()

const SPALTEN: PersonImportSpalte[] = PERSONALDATEN_FELDER.map(
  f => ({ field: f.key, headerName: f.label, width: f.art === 'datum' ? 140 : 180 }))
const SPALTENNAMEN = PERSONALDATEN_FELDER.map(f => f.key).join(', ')
</script>
