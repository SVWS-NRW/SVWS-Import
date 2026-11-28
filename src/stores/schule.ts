import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { type Schuljahresabschnitt, abschnittLabel, vergleicheAbschnitte } from '@/models/Schule'
import { fetchSchuleStammdaten } from '@/services/svwsService'
import { toAppError, reportError } from '@/services/errorService'

export const useSchuleStore = defineStore('schule', () => {
  const abschnitte = ref<Schuljahresabschnitt[]>([])
  const aktuellerAbschnittId = ref<number | null>(null)
  const schulform = ref<string | null>(null)
  const loaded = ref(false)

  const abschnitteOptions = computed(() =>
    [...abschnitte.value]
      .sort((a, b) => vergleicheAbschnitte(b, a))
      .map(sja => ({ id: sja.id, label: abschnittLabel(sja) }))
  )

  function labelForId(id: number): string {
    const sja = abschnitte.value.find(a => a.id === id)
    return sja ? abschnittLabel(sja) : `ID ${id}`
  }

  function abschnittForId(id: number): Schuljahresabschnitt | undefined {
    return abschnitte.value.find(a => a.id === id)
  }

  async function fetch(): Promise<void> {
    try {
      const stammdaten = await fetchSchuleStammdaten()
      abschnitte.value = Array.isArray(stammdaten.abschnitte) ? stammdaten.abschnitte : []
      aktuellerAbschnittId.value = stammdaten.idSchuljahresabschnitt ?? null
      schulform.value = stammdaten.schulform ?? null

      loaded.value = true
    } catch (e) {
      reportError(toAppError(e, 'SchuleStore'))
      loaded.value = false
    }
  }

  function reset(): void {
    abschnitte.value = []
    aktuellerAbschnittId.value = null
    loaded.value = false
  }

  return {
    abschnitte, aktuellerAbschnittId, schulform, loaded, abschnitteOptions,
    labelForId, abschnittForId, fetch, reset,
  }
})
