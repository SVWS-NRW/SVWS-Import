<template>
  <Button
    v-tooltip.top="'Teilstandorte der eigenen Schulnummer aus der Schuldatei des Landes übernehmen'"
    label="Aus Schuldatei"
    icon="pi pi-building"
    severity="secondary"
    size="small"
    :loading="laedt"
    :disabled="store.uploading"
    @click="uebernehmen"
  />
  <Dialog v-model:visible="meldungSichtbar" header="Teilstandorte aus der Schuldatei" modal :style="{ width: '32rem' }">
    <p class="meldung">{{ meldung }}</p>
    <template #footer>
      <Button label="OK" size="small" @click="meldungSichtbar = false" />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import {
  KATALOG_DEFINITIONEN,
  anschriftSchluessel,
  teilstandorteAusSchuldatei,
  type KatalogImportRow,
  type TeilstandortDetails,
} from '@/models/WeitereKataloge'
import { useKatalogImportStore } from '@/stores/weitereKataloge'
import { useSchuleStore } from '@/stores/schule'
import { useSchuleStammdatenImportStore } from '@/stores/schuleStammdatenImport'
import { fetchSchuldateiTeilstandorte } from '@/services/weitereKatalogeService'
import { toAppError } from '@/services/errorService'
import { generateId } from '@/utils/idHelper'

const store = useKatalogImportStore('teilstandorte')
const schule = useSchuleStore()
const stammdaten = useSchuleStammdatenImportStore()
const laedt = ref(false)
const meldung = ref('')
const meldungSichtbar = ref(false)

function zeige(text: string): void {
  meldung.value = text
  meldungSichtbar.value = true
}

async function uebernehmen(): Promise<void> {
  laedt.value = true
  try {
    if (!stammdaten.stammdaten) {
      const ergebnis = await stammdaten.ladeAktuell()
      if (ergebnis.error) throw new Error(ergebnis.error)
    }
    if (!schule.loaded) await schule.fetch()
    const idAbschnitt = schule.aktuellerAbschnittId
    if (!stammdaten.schulnummer || idAbschnitt === null) throw new Error('Schulnummer oder aktueller Abschnitt der Schule sind nicht bekannt')
    if (store.existing.length === 0) await store.loadExisting()

    const liste = await fetchSchuldateiTeilstandorte(stammdaten.schulnummer, idAbschnitt)
    if (liste.length === 0) {
      zeige(`Die Schuldatei enthält für die Schulnummer ${stammdaten.schulnummer} keine Teilstandorte.`)
      return
    }

    const vorhanden = store.existing as TeilstandortDetails[]
    const belegt = new Set([
      ...vorhanden.map(e => (e.adrMerkmal ?? '').trim().toUpperCase()),
      ...store.rows.map(r => (r.werte.adrMerkmal ?? '').trim().toUpperCase()),
    ])
    const anschriften = new Set([
      ...vorhanden.map(e => anschriftSchluessel(e.strassenname ?? '', e.hausNr ?? '', e.hausNrZusatz ?? '', e.plz ?? '')),
      ...store.rows.map(r => anschriftSchluessel(r.werte.strassenname ?? '', r.werte.hausNr ?? '', r.werte.hausNrZusatz ?? '', r.werte.plz ?? '')),
    ])
    const { werte, ohneMerkmal } = teilstandorteAusSchuldatei(liste, belegt, anschriften)

    const leer = Object.fromEntries(KATALOG_DEFINITIONEN.teilstandorte.spalten.map(s => [s.feld, '']))
    const zeilen: KatalogImportRow[] = werte.map(w => ({
      _id: generateId(),
      _valid: false,
      _errors: [],
      _sent: false,
      _vorhanden: false,
      werte: { ...leer, ...w },
    }))
    if (zeilen.length > 0) store.addRows(zeilen)

    const teile = [`Die Schuldatei führt ${liste.length} Standort${liste.length === 1 ? '' : 'e'}.`]
    const bekannt = liste.length - zeilen.length - ohneMerkmal
    if (zeilen.length > 0) teile.push(`${zeilen.length} zur Tabelle hinzugefügt; prüfen Sie Merkmal und Kürzel vor dem Senden.`)
    if (bekannt > 0) teile.push(`${bekannt} mit gleicher Anschrift ${bekannt === 1 ? 'steht' : 'stehen'} schon in SVWS oder in der Tabelle.`)
    if (ohneMerkmal > 0) teile.push(`Für ${ohneMerkmal} ist kein Adressmerkmal (A bis H) mehr frei.`)
    zeige(teile.join(' '))
  } catch (e) {
    zeige(`Die Teilstandorte der Schuldatei konnten nicht geladen werden: ${toAppError(e).messageUser}`)
  } finally {
    laedt.value = false
  }
}
</script>

<style scoped>
.meldung {
  margin: 0;
  line-height: 1.5;
}
</style>
