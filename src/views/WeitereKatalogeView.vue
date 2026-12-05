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
      <h2>Weitere Kataloge</h2>
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab v-for="art in reiter" :key="art" :value="art">
          {{ KATALOG_DEFINITIONEN[art].titel }}
          <Badge v-if="anzahl(art) > 0" :value="anzahl(art)" severity="secondary" class="tab-badge" />
        </Tab>
      </TabList>
      <TabPanels>
        <!-- erst beim Öffnen laden, damit nicht alle Kataloge auf einmal abgefragt werden -->
        <TabPanel v-for="art in reiter" :key="art" :value="art">
          <KatalogImportTab
            v-if="geoeffnet.has(art)"
            :art="art"
            :zeilenErgaenzen="art === 'schulen' ? zeilenErgaenzen : undefined"
          >
            <template v-if="art === 'schulen'" #aktionen>
              <LandesschullisteAuswahl />
            </template>
          </KatalogImportTab>
        </TabPanel>
      </TabPanels>
    </Tabs>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Badge from 'primevue/badge'
import ConfirmDialog from 'primevue/confirmdialog'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import KatalogImportTab from '@/components/kataloge/KatalogImportTab.vue'
import LandesschullisteAuswahl from '@/components/kataloge/LandesschullisteAuswahl.vue'
import { useLandesschulliste } from '@/composables/useLandesschulliste'
import { KATALOG_DEFINITIONEN, SCHULFORMEN_MIT_FACHKLASSEN, SCHULFORMEN_MIT_PRIMARSTUFE, type KatalogArt } from '@/models/WeitereKataloge'
import { useKatalogImportStore } from '@/stores/weitereKataloge'
import { useSchuleStore } from '@/stores/schule'

const router = useRouter()
const schuleStore = useSchuleStore()
const { zeilenErgaenzen } = useLandesschulliste()

const reiter = computed<KatalogArt[]>(() => [
  'foerderschwerpunkte',
  ...(SCHULFORMEN_MIT_FACHKLASSEN.includes(schuleStore.schulform ?? '') ? ['fachklassen' as const] : []),
  'religionen',
  'erzieherarten',
  'telefonarten',
  'haltestellen',
  'fahrschuelerarten',
  'entlassgruende',
  ...(SCHULFORMEN_MIT_PRIMARSTUFE.includes(schuleStore.schulform ?? '') ? ['kindergaerten' as const] : []),
  'schulen',
])

const activeTab = ref<KatalogArt>('foerderschwerpunkte')
const geoeffnet = reactive(new Set<KatalogArt>())
watch(activeTab, art => geoeffnet.add(art), { immediate: true })

function anzahl(art: KatalogArt): number {
  return useKatalogImportStore(art).totalCount
}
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

.tab-badge {
  margin-left: 0.4rem;
}
</style>
