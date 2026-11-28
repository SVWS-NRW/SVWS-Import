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
      <h2>Teilleistungen</h2>
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="arten">Teilleistungsarten</Tab>
        <Tab value="schueler">Schüler-Teilleistungen</Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="arten">
          <TeilleistungsartenKatalog />
        </TabPanel>
        <TabPanel value="schueler">
          <Message severity="info" :closable="false" class="spaeter">
            Die Teilleistungen der Schüler folgen später. Der SVWS-Server bietet noch keine Endpunkte, um sie
            zu den Fächern eines Lernabschnitts anzulegen und zu ändern. Die Teilleistungsarten können Sie
            schon jetzt im Reiter „Teilleistungsarten“ vorbereiten.
          </Message>
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import TeilleistungsartenKatalog from '@/components/teilleistungen/TeilleistungsartenKatalog.vue'

const router = useRouter()
const activeTab = ref('arten')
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

.spaeter {
  margin-top: 0.75rem;
}
</style>
