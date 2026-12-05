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
      <h2>Statistik</h2>
    </div>

    <Message severity="info" :closable="false">
      Hier entstehen Importe für Daten, die für die amtliche Schulstatistik noch fehlen. Bisher gibt es noch keinen.
      Die Merkmale der Schule für die Statistik pflegen Sie in der Kachel <strong>Schule</strong>, Reiter „Merkmale“.
    </Message>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'

const router = useRouter()
</script>

<style scoped>
.table-view {
  display: flex;
  flex-direction: column;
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
</style>
