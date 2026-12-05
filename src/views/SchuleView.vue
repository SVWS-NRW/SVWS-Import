<template>
  <div class="table-view">
    <div class="header-left">
      <Button
        icon="pi pi-arrow-left"
        text
        rounded
        @click="router.push({ name: 'import' })"
        aria-label="Zurück"
      />
      <h2>Schule</h2>
      <span v-if="store.stammdaten" class="schule-info">
        Schulnummer {{ store.schulnummer }} · Schulform {{ store.schulform }}
      </span>
    </div>

    <Message v-if="ladeFehler" severity="error" :closable="false">{{ ladeFehler }}</Message>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="adresse">
          Adressdaten
          <Badge v-if="store.anzahlAenderungen('adresse') > 0" :value="store.anzahlAenderungen('adresse')" severity="warn" class="tab-badge" />
        </Tab>
        <Tab value="teilstandorte">
          Teilstandorte
          <Badge v-if="teilstandorte.totalCount > 0" :value="teilstandorte.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="merkmale">
          Merkmale
          <Badge v-if="store.anzahlAenderungen('merkmale') > 0" :value="store.anzahlAenderungen('merkmale')" severity="warn" class="tab-badge" />
        </Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="adresse">
          <SchulFelderTab gruppe="adresse" @neuLaden="laden">
            <template #hinweis>
              Bezeichnung, Anschrift und Kontaktdaten der eigenen Schule. „Aus Landesschulliste“ übernimmt die Angaben
              zur eigenen Schulnummer aus der Schuldatei des Landes.
            </template>
          </SchulFelderTab>
        </TabPanel>
        <TabPanel value="teilstandorte">
          <KatalogImportTab v-if="besucht.has('teilstandorte')" art="teilstandorte">
            <template #aktionen>
              <SchuldateiTeilstandorte />
            </template>
          </KatalogImportTab>
        </TabPanel>
        <TabPanel value="merkmale">
          <SchulFelderTab gruppe="merkmale" @neuLaden="laden">
            <template #hinweis>
              Merkmale der Schule für die amtliche Schulstatistik. Angezeigt werden nur die Merkmale, die es an der
              Schulform gibt. Katalogwerte als Schlüssel oder Text (z. B. 1 oder „Genehmigte Ganztagsschule“), Ja/Nein-Werte als J/N.
            </template>
          </SchulFelderTab>
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Badge from 'primevue/badge'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import SchulFelderTab from '@/components/schule/SchulFelderTab.vue'
import SchuldateiTeilstandorte from '@/components/schule/SchuldateiTeilstandorte.vue'
import KatalogImportTab from '@/components/kataloge/KatalogImportTab.vue'
import { useSchuleStammdatenImportStore } from '@/stores/schuleStammdatenImport'
import { useKatalogImportStore } from '@/stores/weitereKataloge'

const router = useRouter()
const store = useSchuleStammdatenImportStore()
const teilstandorte = useKatalogImportStore('teilstandorte')
const activeTab = ref('adresse')
/** Der Reiter „Teilstandorte“ lädt seine Daten erst beim ersten Öffnen */
const besucht = reactive(new Set<string>(['adresse']))
watch(activeTab, tab => besucht.add(tab))
const ladeFehler = ref('')

async function laden(): Promise<void> {
  ladeFehler.value = (await store.ladeAktuell()).error ?? ''
}

onMounted(laden)
</script>

<style scoped>
.table-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 0.75rem;
  padding: 0.75rem 1.5rem 1.5rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

h2 {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 600;
}

.schule-info {
  margin-left: 0.75rem;
  color: var(--p-text-muted-color);
}

.tab-badge {
  margin-left: 0.4rem;
}
</style>
