<template>
  <PersonImportTab :store="store" person="lehrer" :parse="parseLehrerAbschnittsdatenCsv" :spalten="SPALTEN">
    <template #hinweis>
      CSV-Datei (z.&nbsp;B. <strong>lehrer-abschnittsdaten.csv</strong>) mit <strong>Kürzel</strong> (oder
      <strong>Lehrer-ID</strong> bzw. <strong>Nachname</strong> und <strong>Vorname</strong>),
      <strong>Schuljahr</strong>, <strong>Abschnitt</strong> und mindestens einer der Spalten
      <strong>pflichtstundensoll</strong>, <strong>rechtsverhaeltnis</strong>, <strong>beschaeftigungsart</strong>,
      <strong>einsatzstatus</strong>, <strong>stammschulnummer</strong> laden. Der Schuljahresabschnitt muss im
      SVWS-Server vorhanden sein. Fehlen die Abschnittsdaten der Lehrkraft, werden sie angelegt, sonst
      überschrieben; leere Zellen ändern nichts.
    </template>
  </PersonImportTab>
</template>

<script setup lang="ts">
import PersonImportTab, { type PersonImportSpalte } from '@/components/person/PersonImportTab.vue'
import type { PersonImportTabStore } from '@/stores/personImport'
import { parseLehrerAbschnittsdatenCsv } from '@/utils/csvParser'

defineProps<{ store: PersonImportTabStore }>()

const SPALTEN: PersonImportSpalte[] = [
  { field: 'schuljahr', headerName: 'Schuljahr', width: 110 },
  { field: 'abschnitt', headerName: 'Abschnitt', width: 110 },
  { field: 'pflichtstundensoll', headerName: 'Pflichtstundensoll', width: 160 },
  { field: 'rechtsverhaeltnis', headerName: 'Rechtsverhältnis', width: 150 },
  { field: 'beschaeftigungsart', headerName: 'Beschäftigungsart', width: 160 },
  { field: 'einsatzstatus', headerName: 'Einsatzstatus', width: 130 },
  { field: 'stammschulnummer', headerName: 'Stammschulnr.', width: 140 },
]
</script>
