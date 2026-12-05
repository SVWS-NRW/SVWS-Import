import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  KATALOG_DEFINITIONEN,
  type KatalogArt,
  type KatalogDefinition,
  type KatalogEintrag,
  type KatalogImportRow,
  type KatalogKontext,
  type KatalogWerte,
  type LandesschulEintrag,
} from '@/models/WeitereKataloge'
import { fetchWeitereKatalogeKontext } from '@/services/katalogService'
import { fetchKatalogEintraege, createKatalogEintrag, fetchLandesschulliste } from '@/services/weitereKatalogeService'
import { toAppError } from '@/services/errorService'
import { jaNeinFehler } from '@/utils/jaNein'
import { useSchuleStore } from './schule'

/** Landeskataloge (allinone.json) für alle Reiter; werden je Schuljahr einmal geladen */
export const useKatalogKontextStore = defineStore('katalogKontext', () => {
  const kontext = ref<KatalogKontext | null>(null)
  let laufend: Promise<KatalogKontext> | null = null
  let laufendSchuljahr: number | null = null

  /** Lädt die Kataloge für das Schuljahr des aktuellen Abschnitts der Schule */
  async function laden(): Promise<KatalogKontext> {
    const schule = useSchuleStore()
    if (!schule.loaded) await schule.fetch()
    const schuljahr = schule.abschnittForId(schule.aktuellerAbschnittId ?? -1)?.schuljahr
    if (schuljahr === undefined) throw new Error('Der aktuelle Schuljahresabschnitt der Schule ist nicht bekannt')
    if (kontext.value?.schuljahr === schuljahr) return kontext.value
    if (!laufend || laufendSchuljahr !== schuljahr) {
      laufendSchuljahr = schuljahr
      laufend = fetchWeitereKatalogeKontext(schuljahr)
        .then(k => (kontext.value = k))
        .finally(() => { laufend = null })
    }
    return laufend
  }

  return { kontext, laden }
})

/** Landesschulliste des Servers; wird einmal geladen und für Auswahl und Ergänzung genutzt */
export const useLandesschullisteStore = defineStore('landesschulliste', () => {
  const eintraege = ref<LandesschulEintrag[]>([])
  const geladen = ref(false)
  let laufend: Promise<LandesschulEintrag[]> | null = null

  const nachSchulnummer = computed(() => new Map(eintraege.value.map(e => [e.SchulNr.trim(), e])))

  async function laden(): Promise<LandesschulEintrag[]> {
    if (geladen.value) return eintraege.value
    laufend ??= fetchLandesschulliste()
      .then(liste => {
        eintraege.value = liste
        geladen.value = true
        return liste
      })
      .finally(() => { laufend = null })
    return laufend
  }

  return { eintraege, geladen, nachSchulnummer, laden }
})

function erzeugeStore(art: KatalogArt) {
  // Methoden der Definition sind bivariant, daher genügt der gemeinsame Eintragstyp
  const definition = KATALOG_DEFINITIONEN[art] as KatalogDefinition<KatalogEintrag>

  return defineStore(`katalog-${art}`, () => {
    const rows = ref<KatalogImportRow[]>([])
    const existing = ref<KatalogEintrag[]>([])
    const uploading = ref(false)
    const uploadProgress = ref(0)
    const uploadTotal = ref(0)
    const uploadCancelled = ref(false)
    const loadingExisting = ref(false)
    const kontextStore = useKatalogKontextStore()

    const totalCount = computed(() => rows.value.length)
    const validCount = computed(() => rows.value.filter(r => r._valid && !r._sent).length)
    const sentCount = computed(() => rows.value.filter(r => r._sent).length)
    const errorCount = computed(() => rows.value.filter(r => !r._valid && !r._vorhanden && !r._sent).length)
    const vorhandenCount = computed(() => rows.value.filter(r => r._vorhanden && !r._sent).length)

    /** Vorhandene Einträge für die Anzeige; Feld s0, s1, … gehört zur jeweiligen Spalte der Definition */
    const existingRows = computed(() => {
      const k = kontextStore.kontext
      if (!k) return []
      return existing.value.map(e =>
        Object.fromEntries(definition.vorhandenSpalten.map((s, i) => [`s${i}`, s.wert(e, k)])))
    })

    function setRows(newRows: KatalogImportRow[]): void {
      rows.value = newRows
    }

    /** Hängt Zeilen an und prüft alle Zeilen neu */
    function addRows(neueRows: KatalogImportRow[]): void {
      rows.value = [...rows.value, ...neueRows]
      validateAll()
    }

    function updateRow(id: string, feld: string, wert: string): void {
      const idx = rows.value.findIndex(r => r._id === id)
      if (idx !== -1) {
        const row = rows.value[idx]
        rows.value[idx] = { ...row, werte: { ...row.werte, [feld]: wert }, _serverError: undefined }
        validateAll()
      }
    }

    function deleteRow(id: string): void {
      rows.value = rows.value.filter(r => r._id !== id)
      validateAll()
    }

    function formatFehler(w: KatalogWerte): string[] {
      const fehler: string[] = []
      for (const s of definition.spalten) {
        const wert = (w[s.feld] ?? '').trim()
        if (!wert) {
          if (s.pflicht) fehler.push(`${s.titel} fehlt`)
          continue
        }
        if (s.maxLaenge && wert.length > s.maxLaenge) fehler.push(`${s.titel} zu lang (max. ${s.maxLaenge} Zeichen)`)
        if (s.typ === 'ganzzahl' && !/^\d+$/.test(wert)) fehler.push(`${s.titel}: ganze Zahl ab 0 erwartet`)
        if (s.typ === 'zahl' && !/^\d+([.,]\d+)?$/.test(wert)) fehler.push(`${s.titel}: Zahl ab 0 erwartet`)
        if (s.typ === 'janein') fehler.push(...jaNeinFehler([[wert, s.titel]]))
      }
      return fehler
    }

    /**
     * Prüft alle Zeilen. Doppelungen in der Datei werden ab dem zweiten Vorkommen gemeldet;
     * fehlerfreie Zeilen, deren Eintrag schon in der Datenbank steht, gelten als „Vorhanden“.
     */
    function validateAll(): void {
      const k = kontextStore.kontext
      if (!k) return
      const vorhandeneSchluessel = new Set(existing.value.map(e => definition.eintragSchluessel(e, k)).filter(Boolean))
      const eindeutig = (definition.eindeutigeFelder ?? []).map(f => ({
        ...f,
        vergeben: new Set(existing.value.map(e => (f.wert(e) ?? '').trim().toLowerCase()).filter(Boolean)),
        gesehen: new Set<string>(),
      }))
      const gesehen = new Set<string>()

      rows.value = rows.value.map(row => {
        const schluessel = definition.zeilenSchluessel(row.werte, k)
        const doppelt = schluessel !== '' && gesehen.has(schluessel)
        if (schluessel) gesehen.add(schluessel)
        if (row._sent) return row

        const errors = [...formatFehler(row.werte), ...definition.pruefe(row.werte, k)]
        if (doppelt) errors.push(definition.doppeltMeldung)
        for (const f of eindeutig) {
          const roh = (row.werte[f.feld] ?? '').trim()
          const wert = roh.toLowerCase()
          if (!wert) continue
          if (f.vergeben.has(wert)) errors.push(`${f.titel} „${roh}“ ist in der Datenbank bereits vergeben`)
          else if (f.gesehen.has(wert)) errors.push(`${f.titel} „${roh}“ kommt in der Datei mehrfach vor`)
          f.gesehen.add(wert)
        }
        if (row._serverError) errors.push(row._serverError)

        const vorhanden = errors.length === 0 && schluessel !== '' && vorhandeneSchluessel.has(schluessel)
        if (vorhanden) errors.push(definition.vorhandenMeldung)
        return { ...row, _errors: errors, _valid: errors.length === 0, _vorhanden: vorhanden }
      })
    }

    /** Entfernt Zeilen, deren Eintrag schon in der Datenbank steht */
    function removeVorhandene(): void {
      rows.value = rows.value.filter(r => !r._vorhanden || r._sent)
    }

    function clear(): void {
      rows.value = []
    }

    async function loadExisting(): Promise<{ error?: string }> {
      loadingExisting.value = true
      try {
        const [eintraege] = await Promise.all([fetchKatalogEintraege(art), kontextStore.laden()])
        existing.value = eintraege
        validateAll()
        return {}
      } catch (e) {
        return { error: `${definition.mehrzahl} konnten nicht geladen werden: ${toAppError(e).messageUser}` }
      } finally {
        loadingExisting.value = false
      }
    }

    async function uploadAll(selectedIds?: Set<string>): Promise<{ sent: number; failed: number }> {
      const k = kontextStore.kontext
      if (!k) return { sent: 0, failed: 0 }
      uploading.value = true
      let sent = 0
      let failed = 0
      const useSelection = selectedIds !== undefined && selectedIds.size > 0
      const zuSenden = (r: KatalogImportRow) => r._valid && !r._sent && (!useSelection || selectedIds!.has(r._id))
      const updated = [...rows.value]
      uploadTotal.value = updated.filter(zuSenden).length
      uploadProgress.value = 0
      uploadCancelled.value = false

      for (let i = 0; i < updated.length; i++) {
        if (uploadCancelled.value) break
        const row = updated[i]
        if (!zuSenden(row)) continue
        const result = await createKatalogEintrag(art, definition.payload(row.werte, k))
        if (result.success) {
          updated[i] = { ...row, _sent: true, _errors: [] }
          sent++
        } else {
          const meldung = result.error ?? 'Unbekannter Fehler'
          updated[i] = { ...row, _valid: false, _errors: [meldung], _serverError: meldung }
          failed++
        }
        uploadProgress.value++
      }
      rows.value = updated
      uploading.value = false
      return { sent, failed }
    }

    function stopUpload(): void {
      uploadCancelled.value = true
    }

    return {
      rows,
      existing,
      existingRows,
      uploading,
      uploadProgress,
      uploadTotal,
      loadingExisting,
      totalCount,
      validCount,
      sentCount,
      errorCount,
      vorhandenCount,
      setRows,
      addRows,
      updateRow,
      deleteRow,
      validateAll,
      removeVorhandene,
      clear,
      loadExisting,
      uploadAll,
      stopUpload,
    }
  })
}

const stores = new Map<KatalogArt, ReturnType<typeof erzeugeStore>>()

/** Store der Importzeilen eines Katalogs; je Katalog ein eigener Pinia-Store */
export function useKatalogImportStore(art: KatalogArt) {
  let useStore = stores.get(art)
  if (!useStore) {
    useStore = erzeugeStore(art)
    stores.set(art, useStore)
  }
  return useStore()
}
