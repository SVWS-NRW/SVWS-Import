<template>
  <Dialog
    :visible="visible"
    header="Zugang zur MariaDB als root"
    :modal="true"
    :draggable="false"
    :closable="true"
    :style="{ width: 'min(480px, calc(100vw - 2rem))' }"
    @update:visible="v => { if (!v) abbrechen() }"
  >
    <form id="root-zugang-form" class="root-form" @submit.prevent="bestaetigen">
      <p>
        Zum Anlegen des Schemas <strong>{{ schema }}</strong> braucht der SVWS-Server einen Datenbankbenutzer mit
        root-Rechten. Die Angaben werden nur für diesen Vorgang verwendet und nicht gespeichert.
      </p>
      <div class="field">
        <label for="root-user">Benutzer</label>
        <InputText id="root-user" v-model="benutzer" autocomplete="off" class="w-full" />
      </div>
      <div class="field">
        <label for="root-password">Kennwort</label>
        <Password
          id="root-password"
          v-model="kennwort"
          :feedback="false"
          toggleMask
          autocomplete="off"
          class="w-full"
          inputClass="w-full"
          :inputProps="{ autofocus: true }"
        />
      </div>
    </form>
    <template #footer>
      <Button label="Abbrechen" severity="secondary" text @click="abbrechen" />
      <Button
        type="submit"
        form="root-zugang-form"
        label="Schema anlegen"
        icon="pi pi-database"
        :disabled="!benutzer.trim() || !kennwort"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'
import type { BenutzerKennwort } from '@/models/StatistikImport'

const props = defineProps<{ visible: boolean; schema: string }>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  bestaetigt: [root: BenutzerKennwort]
}>()

const benutzer = ref('root')
// Nur hier und nur bis zum Schließen des Dialogs vorhanden
const kennwort = ref('')

watch(() => props.visible, v => { if (!v) kennwort.value = '' })

function bestaetigen(): void {
  if (!benutzer.value.trim() || !kennwort.value) return
  const root = { user: benutzer.value.trim(), password: kennwort.value }
  kennwort.value = ''
  emit('update:visible', false)
  emit('bestaetigt', root)
}

function abbrechen(): void {
  kennwort.value = ''
  emit('update:visible', false)
}
</script>

<style scoped>
.root-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field label {
  font-weight: 600;
  font-size: 0.9rem;
}

.w-full,
:deep(.p-password),
:deep(.p-password input) {
  width: 100%;
}
</style>
