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
      <div class="import-card" @click="router.push({ name: 'schueler' })" title="Schülerinnen und Schüler anlegen">
        <i class="pi pi-users card-icon" />
        <strong>Schülerdaten</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'lehrer' })" title="Lehrkräfte anlegen">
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
      <div class="import-card" @click="router.push({ name: 'ortsteile' })" title="Ortsteile anlegen und verwalten">
        <i class="pi pi-map-marker card-icon" />
        <strong>Ortsteile<br>verwalten</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'unterricht' })" title="Klassenunterricht und Kursunterricht importieren">
        <i class="pi pi-book card-icon" />
        <strong>Unterricht</strong>
      </div>
      <div class="import-card" @click="router.push({ name: 'teilleistungen' })" title="Teilleistungsarten verwalten und importieren">
        <i class="pi pi-percentage card-icon" />
        <strong>Teil-<br>leistungen</strong>
      </div>
      <div class="import-card wizard-card" @click="router.push({ name: 'wizard' })" title="Geführter Import Schritt für Schritt">
        <i class="pi pi-list-check card-icon" />
        <strong>Import-<br>Assistent</strong>
      </div>
    </div>

    <div class="import-cards coming-soon-cards">
      <div
        v-for="mod in comingSoonModules"
        :key="mod.id"
        class="import-card coming-soon"
        title="Noch nicht verfügbar"
      >
        <i :class="[mod.icon, 'card-icon']" />
        <strong>{{ mod.label }}</strong>
        <span class="coming-soon-badge">In Vorbereitung</span>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { importModules } from '@/schemas'
import Button from 'primevue/button'

const router = useRouter()

const comingSoonModules = importModules.filter(m => m.comingSoon)
</script>

<style scoped>
.import-view {
  max-width: 1040px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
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

/* Import-Assistent: eigene Akzentfarbe, da geführter Ablauf statt Direktimport */
.import-card.wizard-card {
  border-color: var(--p-indigo-300);
  background: color-mix(in srgb, var(--p-indigo-500) 8%, var(--p-surface-card));
}

.import-card.wizard-card:hover {
  border-color: var(--p-indigo-500);
  background: color-mix(in srgb, var(--p-indigo-500) 14%, var(--p-surface-card));
}

.import-card.wizard-card .card-icon {
  color: var(--p-indigo-500);
}

:global(.dark) .import-card.wizard-card {
  border-color: var(--p-indigo-700);
  background: color-mix(in srgb, var(--p-indigo-400) 12%, var(--p-surface-card));
}

:global(.dark) .import-card.wizard-card:hover {
  border-color: var(--p-indigo-400);
}

:global(.dark) .import-card.wizard-card .card-icon {
  color: var(--p-indigo-400);
}

.coming-soon-cards {
  margin-top: -0.5rem;
}

.import-card.coming-soon {
  opacity: 0.55;
  cursor: not-allowed;
  border-style: dashed;
}

.import-card.coming-soon:hover {
  border-color: var(--p-surface-border);
}

.coming-soon-badge {
  display: inline-block;
  margin-top: 0.35rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--p-text-muted-color);
  background: var(--p-surface-200, #e5e7eb);
  border-radius: 4px;
  padding: 0.15rem 0.5rem;
}

:global(.dark) .coming-soon-badge {
  background: var(--p-surface-700, #374151);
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
  border: 2px solid var(--p-surface-border);
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
  background: var(--p-surface-card);
}

.import-card:hover {
  border-color: var(--p-primary-400);
}

.import-card.active {
  border-color: var(--p-primary-color);
  background: var(--p-primary-50);
}

:global(.dark) .import-card.active {
  background: color-mix(in srgb, var(--p-primary-color) 18%, var(--p-surface-card));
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
