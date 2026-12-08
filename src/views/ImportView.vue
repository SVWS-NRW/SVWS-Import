<template>
  <div class="import-view">
    <div class="view-header">
      <div>
        <h2>Daten importieren</h2>
        <p class="subtitle">Wähle den Datentyp, den du importieren möchtest.</p>
      </div>
      <Button
        icon="pi pi-question-circle"
        label="Hilfe"
        severity="secondary"
        outlined
        @click="router.push({ name: 'help' })"
      />
    </div>

    <div class="import-cards">
      <div class="import-card" @click="router.push({ name: 'schule' })" title="Adressdaten, Teilstandorte und Merkmale der eigenen Schule importieren">
        <i class="pi pi-home card-icon" />
        <strong>Schule</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'schueler' })" title="Schülerinnen und Schüler anlegen">
        <i class="pi pi-users card-icon" />
        <strong>Schülerdaten</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'lehrer' })" title="Lehrkräfte anlegen sowie Personaldaten und Einwilligungen ergänzen">
        <i class="pi pi-id-card card-icon" />
        <strong>Lehrerdaten</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'klassen' })" title="Klassen anlegen">
        <i class="pi pi-sitemap card-icon" />
        <strong>Klassen</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'jahrgaenge' })" title="Jahrgangsstufen anlegen">
        <i class="pi pi-calendar card-icon" />
        <strong>Jahrgänge</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'faecher' })" title="Fächer anlegen">
        <i class="pi pi-book card-icon" />
        <strong>Fächer</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'schuljahresabschnitte' })" title="Bestehende Abschnitte laden und neue anlegen">
        <i class="pi pi-calendar-plus card-icon" />
        <strong>Schuljahres-<br>abschnitte</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'floskeln' })" title="Floskeln anzeigen, filtern, löschen und importieren">
        <i class="pi pi-comment card-icon" />
        <strong>Floskeln verwalten</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'ankreuzkompetenzen' })" title="Ankreuzkompetenzen verwalten und importieren">
        <i class="pi pi-check-square card-icon" />
        <strong>Ankreuz-<br>kompetenzen</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'betriebe' })" title="Betriebe und Ansprechpartner anlegen">
        <i class="pi pi-building card-icon" />
        <strong>Betriebe</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'orte' })" title="Orte mit PLZ und Ortsteile anlegen">
        <i class="pi pi-map-marker card-icon" />
        <strong>Orte und<br>Ortsteile</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'unterricht' })" title="Klassenunterricht und Kursunterricht importieren">
        <i class="pi pi-book card-icon" />
        <strong>Unterricht</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'teilleistungen' })" title="Teilleistungsarten verwalten und importieren">
        <i class="pi pi-percentage card-icon" />
        <strong>Teil-<br>leistungen</strong>
      </div>
      <div v-if="mitAbitur" class="import-card" @click="router.push({ name: 'abitur' })" title="Abiturdaten importieren: Prüfungsfächer, Note und Status oder alle Fächer mit Noten">
        <i class="pi pi-graduation-cap card-icon" />
        <strong>Abiturdaten</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'kataloge' })" title="Förderschwerpunkte, Fachklassen, Konfessionen, Erzieher- und Telefonarten, Haltestellen, Fahrschülerarten, Entlassgründe, Kindergärten und Schulen anlegen">
        <i class="pi pi-list card-icon" />
        <strong>Weitere<br>Kataloge</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'statistik' })" title="Importe für fehlende Daten der amtlichen Schulstatistik">
        <i class="pi pi-chart-bar card-icon" />
        <strong>Statistik</strong>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import { useSchuleStore } from '@/stores/schule'

const router = useRouter()
const schuleStore = useSchuleStore()

/** Schulformen, an denen das Abitur abgelegt werden kann (Kürzel im SVWS; WB = Weiterbildungskolleg) */
const SCHULFORMEN_MIT_ABITUR = ['GY', 'GE', 'SG', 'FW', 'WF', 'HI', 'BK', 'SB', 'WB']
const mitAbitur = computed(() => SCHULFORMEN_MIT_ABITUR.includes(schuleStore.schulform ?? ''))
</script>

<style scoped>
.import-view {
  max-width: 1040px;
  margin: 0 auto;
  padding: 5rem 1.5rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.view-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

h2 {
  margin: 0;
  font-size: 1.6rem;
}

.subtitle {
  margin: 0.35rem 0 0;
  font-size: 1rem;
  color: var(--p-text-muted-color);
}

.import-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

@media (max-width: 900px) {
  .import-cards {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 640px) {
  .import-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

.import-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.6rem;
  min-height: 8rem;
  padding: 1.25rem 0.75rem;
  border: 2px solid var(--p-content-border-color);
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
  background: var(--p-content-background);
}

.import-card:hover {
  border-color: var(--p-primary-400);
}

.import-card.active {
  border-color: var(--p-primary-color);
  background: var(--p-primary-50);
}

.dark .import-card.active {
  background: color-mix(in srgb, var(--p-primary-color) 18%, transparent);
}

.card-icon {
  font-size: 2.25rem;
  color: var(--p-primary-color);
}

.import-card.active .card-icon {
  color: var(--p-primary-700);
}

.import-card.active strong {
  color: var(--p-primary-900);
}

.import-card.active small {
  color: var(--p-primary-700);
}

.import-card strong {
  display: block;
  font-size: 1.05rem;
  line-height: 1.25;
}

.import-card small {
  color: var(--p-text-muted-color);
  display: block;
  font-size: 0.85rem;
  line-height: 1.3;
}
</style>
