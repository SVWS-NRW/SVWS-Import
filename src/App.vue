<template>
  <div class="app-shell" :class="{ 'has-nav': mitNavigation }">
    <nav v-if="mitNavigation" class="app-nav">
      <div class="nav-brand">SVWS-Import</div>
      <div class="nav-links">
        <RouterLink :to="{ name: 'import' }" class="nav-link" v-if="auth.darfNutzen('import')">
          <i class="pi pi-file-import" /> Import
        </RouterLink>
        <RouterLink :to="{ name: 'export' }" class="nav-link" v-if="auth.darfNutzen('export')">
          <i class="pi pi-file-export" /> Export
        </RouterLink>
        <RouterLink :to="{ name: 'wizard' }" class="nav-link" v-if="auth.darfNutzen('import')" title="Geführter Import Schritt für Schritt">
          <i class="pi pi-list-check" /> Import-Assistent
        </RouterLink>
        <RouterLink :to="{ name: 'schueler' }" class="nav-link" v-if="auth.darfNutzen('import') && schuelerStore.totalCount > 0">
          <i class="pi pi-users" /> Schüler
          <Badge :value="schuelerStore.totalCount" severity="secondary" />
        </RouterLink>
        <RouterLink :to="{ name: 'lehrer' }" class="nav-link" v-if="auth.darfNutzen('import') && lehrerStore.totalCount > 0">
          <i class="pi pi-id-card" /> Lehrer
          <Badge :value="lehrerStore.totalCount" severity="secondary" />
        </RouterLink>
      </div>
      <div class="nav-conn">
        <span class="conn-info">
          <i class="pi pi-circle-fill" style="color: #22c55e; font-size: 0.8rem;" />
          {{ auth.schema }}@{{ shortUrl }}
        </span>
        <Button
          :icon="themeIcon"
          severity="secondary"
          text
          :aria-label="themeAriaLabel"
          @click="toggleDark"
        />
        <Button
          label="Trennen"
          icon="pi pi-power-off"
          severity="secondary"
          text
          @click="handleDisconnect"
        />
      </div>
    </nav>

    <Button
      v-if="!mitNavigation"
      :icon="themeIcon"
      severity="secondary"
      text
      class="dark-mode-fab"
      :aria-label="themeAriaLabel"
      @click="toggleDark"
    />

    <main class="app-main">
      <RouterView />
    </main>

    <Toast position="bottom-right" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Badge from 'primevue/badge'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'
import { useSchuelerStore } from '@/stores/schueler'
import { useLehrerStore } from '@/stores/lehrer'
import { useStatistikImportStore } from '@/stores/statistikImport'
import { useDarkMode } from '@/composables/useDarkMode'
import { setToastService } from '@/services/errorService'

setToastService(useToast())
const { mode, toggle: toggleDark } = useDarkMode()
const auth = useAuthStore()
const schuelerStore = useSchuelerStore()
const lehrerStore = useLehrerStore()
const statistikImportStore = useStatistikImportStore()
const router = useRouter()
const route = useRoute()

const mitNavigation = computed(() => auth.isConnected && !route.meta.ohneNavigation)

const themeIcon = computed(() => {
  if (mode.value === 'dark') return 'pi pi-moon'
  if (mode.value === 'light') return 'pi pi-sun'
  return 'pi pi-desktop'
})

const themeAriaLabel = computed(() => {
  if (mode.value === 'dark') return 'Dunkel-Modus aktiv – klicken für System-Modus'
  if (mode.value === 'light') return 'Hell-Modus aktiv – klicken für Dunkel-Modus'
  return 'System-Modus aktiv – klicken für Hell-Modus'
})

const shortUrl = computed(() => {
  try {
    return new URL(auth.baseUrl).hostname
  } catch {
    return auth.baseUrl
  }
})

function handleDisconnect(): void {
  auth.disconnect()
  schuelerStore.clear()
  lehrerStore.clear()
  statistikImportStore.reset()
  router.push({ name: 'connect' })
}
</script>

<style>
*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  font-family: system-ui, -apple-system, sans-serif;
}

#app {
  height: 100%;
}

/* Dezent abgesetzte Flächen wie Tabellenköpfe und Etiketten; PrimeVue hat dafür keine passende Variable */
:root {
  --app-surface-subtle: var(--p-surface-100);
}

:root.dark {
  --app-surface-subtle: var(--p-surface-800);
}

/* Grundfarben der Seite im Dark Mode; PrimeVue setzt sie nicht selbst */
html.dark {
  background: var(--p-surface-900);
  color: var(--p-text-color);
}

.p-tooltip .p-tooltip-text {
  font-size: 0.85rem;
  padding: 0.3rem 0.5rem;
}

.p-fileupload-label,
.p-fileupload-basic-content span:not(.p-button-label):not(.p-button-icon) {
  font-size: 0.9rem !important;
  color: var(--p-text-muted-color);
}

/* Dialoge (Spalten-Zuordnung, Bestätigungen zum Löschen/Leeren, Floskel-Import) */
.p-dialog .p-dialog-header {
  padding: 1rem 1.25rem;
  font-size: 1.15rem;
}

.p-dialog .p-dialog-content {
  padding: 0.75rem 1.25rem;
  font-size: 0.95rem;
}

.p-dialog .p-dialog-content p {
  font-size: 0.95rem;
  margin: 0 0 0.6rem;
}

.p-dialog .p-dialog-footer {
  padding: 0.75rem 1.25rem;
}

.p-dialog .p-dialog-footer .p-button {
  font-size: 0.9rem;
  padding: 0.35rem 0.75rem;
}

.p-dialog table thead th,
.p-dialog table tbody td {
  font-size: 0.9rem;
  padding: 0.35rem 0.6rem;
}

.p-dialog .p-inputtext {
  font-size: 0.9rem;
  padding: 0.35rem 0.5rem;
}

.p-dialog .p-select .p-select-label {
  font-size: 0.9rem;
  padding: 0.35rem 0.5rem;
}

.p-dialog .p-select .p-select-dropdown .p-icon {
  width: 0.8rem;
  height: 0.8rem;
}

/* Tabs in den Import-Ansichten (Schüler, Unterricht, Betriebe) */
.p-tablist .p-tab {
  font-size: 1.1rem;
}
</style>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.app-nav {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  padding: 0 1.5rem;
  height: 60px;
  background: var(--p-content-background);
  border-bottom: 1px solid var(--p-content-border-color);
  flex-shrink: 0;
}

.nav-brand {
  font-weight: 700;
  font-size: 1.55rem;
  color: var(--p-primary-color);
  white-space: nowrap;
}

.nav-links {
  display: flex;
  gap: 0.35rem;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.9rem;
  border-radius: 8px;
  text-decoration: none;
  color: var(--p-text-color);
  font-size: 1.15rem;
  transition: background 0.15s;
}

.nav-link:hover,
.nav-link.router-link-active {
  background: var(--p-primary-50);
  color: var(--p-primary-color);
}

/* --p-primary-50 ist auch im Dark Mode fast weiß */
.dark .nav-link:hover,
.dark .nav-link.router-link-active {
  background: color-mix(in srgb, var(--p-primary-color) 18%, transparent);
}

.nav-conn {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.conn-info {
  font-size: 1.1rem;
  color: var(--p-text-muted-color);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.nav-conn :deep(.p-button-label),
.nav-conn :deep(.p-button-icon) {
  font-size: 1.1rem;
}

.app-main {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.dark-mode-fab {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 100;
}
</style>
