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
      <h2>Orte und Ortsteile</h2>
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="orte">
          Orte
          <Badge v-if="orteStore.totalCount > 0" :value="orteStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="ortsteile">
          Ortsteile
          <Badge v-if="ortsteileStore.totalCount > 0" :value="ortsteileStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="orte">
          <OrteImportTab />
        </TabPanel>
        <TabPanel value="ortsteile">
          <OrtsteileImportTab />
        </TabPanel>
      </TabPanels>
    </Tabs>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Badge from 'primevue/badge'
import ConfirmDialog from 'primevue/confirmdialog'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import OrteImportTab from '@/components/orte/OrteImportTab.vue'
import OrtsteileImportTab from '@/components/orte/OrtsteileImportTab.vue'
import { useOrteStore } from '@/stores/orte'
import { useOrtsteileStore } from '@/stores/ortsteile'

const router = useRouter()
const orteStore = useOrteStore()
const ortsteileStore = useOrtsteileStore()
const activeTab = ref('orte')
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
