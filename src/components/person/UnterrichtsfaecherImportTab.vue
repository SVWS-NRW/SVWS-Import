<template>
  <PersonImportTab :store="store" person="lehrer" :parse="parseUnterrichtsfaecherCsv" :spalten="SPALTEN">
    <template #hinweis>
      CSV-Datei (z.&nbsp;B. <strong>lehrer-unterrichtsfaecher.csv</strong>) mit <strong>Kürzel</strong> (oder
      <strong>Lehrer-ID</strong> bzw. <strong>Nachname</strong> und <strong>Vorname</strong>) und <strong>Fach</strong>
      (Kürzel oder Bezeichnung, alternativ <strong>idFach</strong>) laden; optional <strong>sek1</strong>,
      <strong>sek2</strong> (J/N), <strong>bemerkung</strong>, <strong>gueltigVon</strong> und
      <strong>gueltigBis</strong>. Je Lehrkraft und Fach gibt es einen Eintrag: Er wird angelegt oder
      überschrieben; leere Zellen ändern nichts.
    </template>
  </PersonImportTab>
</template>

<script setup lang="ts">
import PersonImportTab, { type PersonImportSpalte } from '@/components/person/PersonImportTab.vue'
import type { PersonImportTabStore } from '@/stores/personImport'
import { parseUnterrichtsfaecherCsv } from '@/utils/csvParser'

defineProps<{ store: PersonImportTabStore }>()

const SPALTEN: PersonImportSpalte[] = [
  { field: 'fach', headerName: 'Fach', width: 140 },
  { field: 'idFach', headerName: 'ID Fach', width: 110, nurWennGefuellt: true },
  { field: 'sek1', headerName: 'Sek I', width: 90 },
  { field: 'sek2', headerName: 'Sek II', width: 90 },
  { field: 'bemerkung', headerName: 'Bemerkung', width: 200, flex: 1 },
  { field: 'gueltigVon', headerName: 'Gültig von', width: 130 },
  { field: 'gueltigBis', headerName: 'Gültig bis', width: 130 },
]
</script>
