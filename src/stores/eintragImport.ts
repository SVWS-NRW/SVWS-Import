/**
 * Ablauf für Importe, die Einträge zu vorhandenen Schülern anlegen oder überschreiben (Sprachen, KAoA).
 * Die Datenarten unterscheiden sich in Katalogen, Prüfung, Erkennung vorhandener Einträge und Endpunkten.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { fetchSchuelerAktuell, type UploadResult } from '@/services/svwsService'
import type { SchuelerImportZeile, ImportDaten } from '@/models/SchuelerImportZeile'
import { normalisiereDatum } from '@/utils/csvParser'
import { buildSchuelerVerzeichnis, pruefeSchueler, type SchuelerVerzeichnis, type FeldFehler } from '@/utils/schuelerAbgleich'

/** Umgang mit Einträgen, die beim Schüler bereits vorhanden sind */
export type DuplikatImportModus = 'ueberspringen' | 'ueberschreiben'

export interface EintragUploadErgebnis {
  sent: number
  updated: number
  skipped: number
  failed: number
}

/** Vorhandener Eintrag beim Schüler; mehrdeutig = mehrere passen, Überschreiben nicht möglich */
export type Vorhanden<D = ImportDaten> =
  | { art: 'keiner' }
  | { art: 'einer'; ueberschreibe: (daten: D) => Promise<UploadResult> }
  | { art: 'mehrdeutig' }

export interface EintragQuelle<R extends SchuelerImportZeile, K, D = ImportDaten> {
  ladeKataloge: () => Promise<K>
  /** Lädt Angaben, die für die Prüfung je Schüler nötig sind; _schuelerId ist dann gesetzt */
  vorbereiten?: (rows: R[]) => Promise<void>
  pruefe: (row: R, kataloge: K) => { daten: D; fehler: FeldFehler[] }
  /** Innerhalb einer Datei darf je Schüler und Schlüssel nur eine Zeile vorkommen; null = noch unbestimmt */
  schluessel: (daten: D) => string | null
  doppelt: { feld: string; text: string }
  mehrdeutig: string
  suche: (idSchueler: number, daten: D) => Promise<Vorhanden<D>>
  legeAn: (idSchueler: number, daten: D) => Promise<UploadResult>
}

export function defineEintragStore<Id extends string, R extends SchuelerImportZeile, K, D = ImportDaten>(storeId: Id, quelle: EintragQuelle<R, K, D>) {
  return defineStore(storeId, () => {
    const rows = ref<R[]>([])
    const uploading = ref(false)
    const uploadProgress = ref(0)
    const uploadTotal = ref(0)
    const uploadCancelled = ref(false)

    const schueler = ref<SchuelerVerzeichnis | null>(null)
    const kataloge = ref<{ wert: K } | null>(null)
    const lookupLoaded = ref(false)
    const lookupLoading = ref(false)

    // ref<R[]>() entpackt den generischen Typ; für den Zugriff wird er zurückgesetzt
    const zeilen = () => rows.value as R[]
    const geladeneKataloge = () => (kataloge.value as { wert: K } | null)?.wert

    const totalCount = computed(() => zeilen().length)
    const validCount = computed(() => zeilen().filter(r => r._valid && !r._sent).length)
    const errorCount = computed(() => zeilen().filter(r => !r._valid && !r._sent).length)
    const sentCount  = computed(() => zeilen().filter(r => r._sent).length)

    async function bereiteVor(liste: R[]): Promise<void> {
      if (!lookupLoaded.value || !quelle.vorbereiten) return
      for (const row of liste) if (!row._sent) pruefeSchueler(row, schueler.value)
      await quelle.vorbereiten(liste)
    }

    async function loadLookup(force = false): Promise<{ error?: string }> {
      if (lookupLoaded.value && !force) return {}
      lookupLoading.value = true
      try {
        const [schuelerList, geladen] = await Promise.all([fetchSchuelerAktuell(true), quelle.ladeKataloge()])
        schueler.value = buildSchuelerVerzeichnis(schuelerList)
        kataloge.value = { wert: geladen } as never
        lookupLoaded.value = true
        await bereiteVor(zeilen())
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
        const k = geladeneKataloge()
        if (lookupLoaded.value && k) {
          const ergebnis = quelle.pruefe(row, k)
          fehler.push(...ergebnis.fehler)
          const schluessel = quelle.schluessel(ergebnis.daten)
          if (row._schuelerId !== null && schluessel !== null) {
            const key = `${row._schuelerId}|${schluessel}`
            if (gesehen.has(key)) fehler.push(quelle.doppelt)
            gesehen.add(key)
          }
        }
        row._result = undefined
        row._errors = fehler.map(f => f.text)
        row._fehlerFelder = [...new Set(fehler.map(f => f.feld))]
        row._valid = fehler.length === 0
      }
    }

    async function setRows(newRows: R[]): Promise<void> {
      // Erst vollständig vorbereiten, damit die Tabelle nie den ungeprüften Stand anzeigt
      await bereiteVor(newRows)
      ;(rows.value as R[]) = newRows
      resolveAndValidate()
    }

    async function updateRow(id: string, changes: Record<string, string>): Promise<void> {
      const row = zeilen().find(r => r._id === id)
      if (!row) return
      Object.assign(row, changes)
      for (const feld of ['geburtsdatum', 'pruefungsdatum', 'vertragsbeginn', 'vertragsende']) {
        if (feld in changes) Object.assign(row, { [feld]: normalisiereDatum(changes[feld].trim()) })
      }
      await bereiteVor(zeilen())
      resolveAndValidate()
    }

    function deleteRow(id: string): void {
      (rows.value as R[]) = zeilen().filter(r => r._id !== id)
      resolveAndValidate()
    }

    function clear(): void {
      rows.value = []
    }

    async function uploadAll(selectedIds: Set<string> | undefined, modus: DuplikatImportModus): Promise<EintragUploadErgebnis> {
      const toSend = zeilen().filter(r => r._valid && !r._sent && (selectedIds === undefined || selectedIds.has(r._id)))
      uploading.value = true
      uploadProgress.value = 0
      uploadTotal.value = toSend.length
      uploadCancelled.value = false
      const ergebnis: EintragUploadErgebnis = { sent: 0, updated: 0, skipped: 0, failed: 0 }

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
        const k = geladeneKataloge()
        if (idSchueler === null || !k) { fail(row, 'Schüler nicht zugeordnet'); continue }
        const { daten } = quelle.pruefe(row, k)

        let vorhanden: Vorhanden<D>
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
          fail(row, quelle.mehrdeutig)
        } else if (vorhanden.art === 'einer') {
          const result = await vorhanden.ueberschreibe(daten)
          if (!result.success) { fail(row, `Überschreiben fehlgeschlagen – ${result.error}`); continue }
          fertig(row, 'ueberschrieben')
          ergebnis.updated++
        } else {
          const result = await quelle.legeAn(idSchueler, daten)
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
