/**
 * Import der Sprachenfolge und der Sprachprüfungen. Beide Stores unterscheiden sich in Prüfung,
 * Erkennung vorhandener Einträge und Endpunkten und teilen sich den Ablauf.
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchSchuelerAktuell,
  fetchSprachbelegungen,
  createSprachbelegung,
  patchSprachbelegung,
  fetchSprachpruefungen,
  createSprachpruefung,
  patchSprachpruefung,
  type UploadResult,
} from '@/services/svwsService'
import { fetchSprachKataloge } from '@/services/katalogService'
import type { SprachZeileBasis, SprachbelegungImportRow, SprachpruefungImportRow, SprachKataloge, SprachPatch } from '@/models/SchuelerSprache'
import { useSchuleStore } from '@/stores/schule'
import { normalisiereDatum } from '@/utils/csvParser'
import { buildSchuelerVerzeichnis, pruefeSchueler, type SchuelerVerzeichnis } from '@/utils/schuelerAbgleich'
import { pruefeBelegung, pruefePruefung, type SprachErgebnis } from '@/utils/sprachPruefungen'

/** Umgang mit Einträgen, die beim Schüler bereits vorhanden sind */
export type SprachDuplikatModus = 'ueberspringen' | 'ueberschreiben'

export interface SprachUploadErgebnis {
  sent: number
  updated: number
  skipped: number
  failed: number
}

/** Vorhandener Eintrag beim Schüler; mehrdeutig = mehrere passen, Überschreiben nicht möglich */
type Vorhanden =
  | { art: 'keiner' }
  | { art: 'einer'; ueberschreibe: (daten: SprachPatch) => Promise<UploadResult> }
  | { art: 'mehrdeutig' }

interface SprachQuelle<R extends SprachZeileBasis> {
  pruefe: (row: R, kataloge: SprachKataloge) => SprachErgebnis
  /** Innerhalb einer Datei darf je Schlüssel nur eine Zeile vorkommen */
  schluessel: (daten: SprachPatch) => string
  suche: (idSchueler: number, daten: SprachPatch) => Promise<Vorhanden>
  lege_an: (idSchueler: number, daten: SprachPatch) => Promise<UploadResult>
}

function defineSprachStore<Id extends string, R extends SprachZeileBasis>(storeId: Id, quelle: SprachQuelle<R>) {
  return defineStore(storeId, () => {
    const schuleStore = useSchuleStore()
    const rows = ref<R[]>([])
    const uploading = ref(false)
    const uploadProgress = ref(0)
    const uploadTotal = ref(0)
    const uploadCancelled = ref(false)

    const schueler = ref<SchuelerVerzeichnis | null>(null)
    const kataloge = ref<SprachKataloge | null>(null)
    const lookupLoaded = ref(false)
    const lookupLoading = ref(false)

    // ref<R[]>() entpackt den generischen Typ; für den Zugriff wird er zurückgesetzt
    const zeilen = () => rows.value as R[]

    const totalCount = computed(() => zeilen().length)
    const validCount = computed(() => zeilen().filter(r => r._valid && !r._sent).length)
    const errorCount = computed(() => zeilen().filter(r => !r._valid && !r._sent).length)
    const sentCount  = computed(() => zeilen().filter(r => r._sent).length)

    async function loadLookup(force = false): Promise<{ error?: string }> {
      if (lookupLoaded.value && !force) return {}
      lookupLoading.value = true
      try {
        await schuleStore.fetch()
        // Der SVWS-Server prüft die Kataloge im Schuljahr des Schülers; geladen werden die aktuellen Schüler
        const abschnitt = schuleStore.aktuellerAbschnittId === null
          ? undefined
          : schuleStore.abschnittForId(schuleStore.aktuellerAbschnittId)
        if (!abschnitt) throw new Error('Das aktuelle Schuljahr konnte nicht bestimmt werden')
        const [schuelerList, geladen] = await Promise.all([fetchSchuelerAktuell(true), fetchSprachKataloge(abschnitt.schuljahr)])
        schueler.value = buildSchuelerVerzeichnis(schuelerList)
        kataloge.value = geladen
        lookupLoaded.value = true
        return {}
      } catch (e) {
        return { error: e instanceof Error ? e.message : 'Fehler beim Laden der Daten' }
      } finally {
        lookupLoading.value = false
      }
    }

    function resolveAndValidate(): void {
      const gesehen = new Set<string>()
      for (const row of zeilen()) {
        if (row._sent) continue
        const fehler = pruefeSchueler(row, lookupLoaded.value ? schueler.value : null)
        if (!row.sprache.trim()) fehler.push({ feld: 'sprache', text: 'Sprache fehlt' })
        if (lookupLoaded.value && kataloge.value) {
          const ergebnis = quelle.pruefe(row, kataloge.value as SprachKataloge)
          fehler.push(...ergebnis.fehler)
          if (row._schuelerId !== null && ergebnis.daten.sprache) {
            const key = `${row._schuelerId}|${quelle.schluessel(ergebnis.daten)}`
            if (gesehen.has(key)) fehler.push({ feld: 'sprache', text: 'Doppelte Zeile für Schüler und Sprache' })
            gesehen.add(key)
          }
        }
        row._result = undefined
        row._errors = fehler.map(f => f.text)
        row._fehlerFelder = [...new Set(fehler.map(f => f.feld))]
        row._valid = fehler.length === 0
      }
    }

    function setRows(newRows: R[]): void {
      (rows.value as R[]) = newRows
      resolveAndValidate()
    }

    function updateRow(id: string, changes: Record<string, string>): void {
      const row = zeilen().find(r => r._id === id)
      if (!row) return
      Object.assign(row, changes)
      for (const feld of ['geburtsdatum', 'pruefungsdatum']) {
        if (feld in changes) Object.assign(row, { [feld]: normalisiereDatum(changes[feld].trim()) })
      }
      resolveAndValidate()
    }

    function deleteRow(id: string): void {
      (rows.value as R[]) = zeilen().filter(r => r._id !== id)
      resolveAndValidate()
    }

    function clear(): void {
      rows.value = []
    }

    async function uploadAll(selectedIds: Set<string> | undefined, modus: SprachDuplikatModus): Promise<SprachUploadErgebnis> {
      const toSend = zeilen().filter(r => r._valid && !r._sent && (selectedIds === undefined || selectedIds.has(r._id)))
      uploading.value = true
      uploadProgress.value = 0
      uploadTotal.value = toSend.length
      uploadCancelled.value = false
      const ergebnis: SprachUploadErgebnis = { sent: 0, updated: 0, skipped: 0, failed: 0 }

      const fail = (row: R, msg: string) => {
        row._errors = [msg]
        row._result = undefined
        row._valid = false
        ergebnis.failed++
      }
      const fertig = (row: R, art: 'angelegt' | 'ueberschrieben') => {
        row._errors = []
        row._result = art
        row._sent = true
      }

      for (const row of toSend) {
        if (uploadCancelled.value) break
        uploadProgress.value++
        const idSchueler = row._schuelerId
        if (idSchueler === null || !kataloge.value) { fail(row, 'Schüler nicht zugeordnet'); continue }
        const { daten } = quelle.pruefe(row, kataloge.value as SprachKataloge)

        let vorhanden: Vorhanden
        try {
          vorhanden = await quelle.suche(idSchueler, daten)
        } catch (e) {
          fail(row, `Vorhandene Einträge konnten nicht geladen werden: ${e instanceof Error ? e.message : ''}`)
          continue
        }

        if (vorhanden.art !== 'keiner' && modus === 'ueberspringen') {
          // Nicht als gesendet markieren: die Zeile kann mit dem anderen Modus erneut gesendet werden
          row._errors = ['Beim Schüler bereits vorhanden — übersprungen']
          row._result = 'uebersprungen'
          ergebnis.skipped++
        } else if (vorhanden.art === 'mehrdeutig') {
          fail(row, 'Mehrere passende Einträge beim Schüler – zum Überschreiben den Jahrgang angeben oder im SVWS-Client ändern')
        } else if (vorhanden.art === 'einer') {
          const result = await vorhanden.ueberschreibe(daten)
          if (!result.success) { fail(row, `Überschreiben fehlgeschlagen – ${result.error}`); continue }
          fertig(row, 'ueberschrieben')
          ergebnis.updated++
        } else {
          const result = await quelle.lege_an(idSchueler, daten)
          if (!result.success) { fail(row, `Anlegen fehlgeschlagen – ${result.error}`); continue }
          fertig(row, 'angelegt')
          ergebnis.sent++
        }
      }

      uploading.value = false
      return ergebnis
    }

    function stopUpload(): void {
      uploadCancelled.value = true
    }

    return {
      rows, uploading, uploadProgress, uploadTotal, lookupLoading, lookupLoaded,
      totalCount, validCount, errorCount, sentCount,
      setRows, updateRow, deleteRow, clear, resolveAndValidate, loadLookup, uploadAll, stopUpload,
    }
  })
}

export const useSprachbelegungenStore = defineSprachStore<'sprachbelegungen', SprachbelegungImportRow>('sprachbelegungen', {
  pruefe: pruefeBelegung,
  schluessel: (daten) => String(daten.sprache),
  suche: async (idSchueler, daten) => {
    const treffer = (await fetchSprachbelegungen(idSchueler)).find(b => b.sprache === daten.sprache)
    return treffer
      ? { art: 'einer', ueberschreibe: (d) => patchSprachbelegung(idSchueler, treffer.sprache, d) }
      : { art: 'keiner' }
  },
  lege_an: createSprachbelegung,
})

export const useSprachpruefungenStore = defineSprachStore<'sprachpruefungen', SprachpruefungImportRow>('sprachpruefungen', {
  pruefe: pruefePruefung,
  schluessel: (daten) => `${daten.sprache}|${daten.istHSUPruefung}|${daten.jahrgang ?? ''}`,
  // Gleich ist eine Prüfung mit derselben Sprache und Prüfungsart; bei mehreren entscheidet der Jahrgang
  suche: async (idSchueler, daten) => {
    let treffer = (await fetchSprachpruefungen(idSchueler))
      .filter(p => p.sprache === daten.sprache && !!p.istHSUPruefung === daten.istHSUPruefung)
    if (daten.jahrgang) {
      // Prüfungen aus anderen Jahrgängen sind eigene Prüfungen; ohne Jahrgang gespeicherte bleiben Kandidaten
      treffer = treffer.filter(p => !p.jahrgang || p.jahrgang === daten.jahrgang)
    }
    if (treffer.length === 0) return { art: 'keiner' }
    if (treffer.length > 1) return { art: 'mehrdeutig' }
    return { art: 'einer', ueberschreibe: (d) => patchSprachpruefung(idSchueler, treffer[0].id, d) }
  },
  lege_an: createSprachpruefung,
})

export type SprachStore = ReturnType<typeof useSprachbelegungenStore> | ReturnType<typeof useSprachpruefungenStore>

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSprachbelegungenStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useSprachpruefungenStore, import.meta.hot))
}
