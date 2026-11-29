/**
 * Gemeinsame Store-Logik für Importe, die je Zeile Angaben zu einer vorhandenen Person ändern:
 * Laden, Zuordnen, Prüfen und Senden. Angelegt wird dabei nichts.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UploadResult } from '@/services/svwsService'
import type { PersonImportZeile } from '@/models/PersonImport'
import type { PersonAbgleich } from '@/stores/personAbgleich'
import { normalisiereDatum } from '@/utils/csvParser'
import type { FeldFehler } from '@/utils/schuelerAbgleich'

/** Fachlicher Teil eines Imports mit den dafür geladenen Katalogen */
export interface PersonImportFachlogik<Row extends PersonImportZeile> {
  /** Prüft die Angaben der Zeile und merkt aufgelöste IDs an ihr */
  pruefe: (row: Row) => FeldFehler[]
  /** Zeilen mit gleichem Schlüssel würden sich überschreiben; null = keine Prüfung */
  doppeltSchluessel: (row: Row) => { schluessel: string; fehler: FeldFehler } | null
  sende: (row: Row, idPerson: number) => Promise<UploadResult>
}

interface PersonImportQuelle<Row extends PersonImportZeile> {
  person: PersonAbgleich
  /** Lädt die Kataloge; offline() prüft ohne sie, solange noch nichts geladen ist */
  lade: () => Promise<PersonImportFachlogik<Row>>
  offline: (row: Row) => FeldFehler[]
  /** Zusätzlich zum Geburtsdatum beim Bearbeiten in ISO-Format zu bringende Felder */
  datumsFelder?: (keyof Row & string)[]
}

export interface PersonImportErgebnis {
  created: number
  updated: number
  skipped: number
  failed: number
}

/** Was die Tabelle vom Store braucht; als Methoden deklariert, damit Stores mit eigenen Zeilentypen passen */
export interface PersonImportTabStore {
  rows: PersonImportZeile[]
  uploading: boolean
  uploadProgress: number
  uploadTotal: number
  lookupLoading: boolean
  lookupLoaded: boolean
  totalCount: number
  validCount: number
  errorCount: number
  sentCount: number
  setRows(rows: PersonImportZeile[]): void
  updateRow(id: string, changes: Record<string, string>): void
  deleteRow(id: string): void
  clear(): void
  resolveAndValidate(): void
  loadLookup(force?: boolean): Promise<{ error?: string }>
  uploadAll(selectedIds?: Set<string>): Promise<PersonImportErgebnis>
  stopUpload(): void
}

export function definePersonImportStore<Row extends PersonImportZeile, Id extends string = string>(
  storeId: Id,
  quelle: PersonImportQuelle<Row>,
) {
  return defineStore(storeId, () => {
    const rows = ref<Row[]>([]) as unknown as import('vue').Ref<Row[]>
    const uploading = ref(false)
    const uploadProgress = ref(0)
    const uploadTotal = ref(0)
    const uploadCancelled = ref(false)

    let pruefePerson: ((row: PersonImportZeile) => FeldFehler[]) | null = null
    let fachlogik: PersonImportFachlogik<Row> | null = null
    const lookupLoaded = ref(false)
    const lookupLoading = ref(false)

    const totalCount = computed(() => rows.value.length)
    const validCount = computed(() => rows.value.filter(r => r._valid && !r._sent).length)
    const errorCount = computed(() => rows.value.filter(r => !r._valid && !r._sent).length)
    const sentCount  = computed(() => rows.value.filter(r => r._sent).length)

    async function loadLookup(force = false): Promise<{ error?: string }> {
      if (lookupLoaded.value && !force) return {}
      lookupLoading.value = true
      try {
        const [person, logik] = await Promise.all([quelle.person.lade(), quelle.lade()])
        pruefePerson = person
        fachlogik = logik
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
      for (const row of rows.value) {
        if (row._sent) continue
        const fehler = pruefePerson ? pruefePerson(row) : [{ feld: 'nachname', text: 'Noch nicht abgeglichen' }]
        fehler.push(...(fachlogik ? fachlogik.pruefe(row) : quelle.offline(row)))

        const doppelt = fachlogik?.doppeltSchluessel(row)
        if (doppelt) {
          if (gesehen.has(doppelt.schluessel)) fehler.push(doppelt.fehler)
          gesehen.add(doppelt.schluessel)
        }

        row._errors = fehler.map(f => f.text)
        row._fehlerFelder = [...new Set(fehler.map(f => f.feld))]
        row._valid = fehler.length === 0
      }
    }

    function setRows(newRows: Row[]): void {
      rows.value = newRows
      resolveAndValidate()
    }

    function updateRow(id: string, changes: Record<string, string>): void {
      const row = rows.value.find(r => r._id === id)
      if (!row) return
      Object.assign(row, changes)
      // In der Tabelle eingegebene Daten (TT.MM.JJJJ) wie beim Einlesen ins ISO-Format bringen
      const werte = row as unknown as Record<string, string>
      for (const feld of ['geburtsdatum', ...(quelle.datumsFelder ?? [])]) {
        if (feld in changes) werte[feld] = normalisiereDatum(werte[feld].trim())
      }
      resolveAndValidate()
    }

    function deleteRow(id: string): void {
      rows.value = rows.value.filter(r => r._id !== id)
      resolveAndValidate()
    }

    function clear(): void {
      rows.value = []
    }

    async function uploadAll(selectedIds?: Set<string>): Promise<PersonImportErgebnis> {
      const toSend = rows.value.filter(r =>
        r._valid && !r._sent && (selectedIds === undefined || selectedIds.has(r._id)),
      )
      uploading.value = true
      uploadProgress.value = 0
      uploadTotal.value = toSend.length
      uploadCancelled.value = false
      const ergebnis: PersonImportErgebnis = { created: 0, updated: 0, skipped: 0, failed: 0 }

      for (const row of toSend) {
        if (uploadCancelled.value) break
        uploadProgress.value++
        const result = row._personId === null || !fachlogik
          ? { success: false, error: 'Zeile ist nicht zugeordnet' }
          : await fachlogik.sende(row, row._personId)
        if (result.success) {
          row._errors = []
          row._sent = true
          row._result = result.aktion
          if (result.aktion === 'angelegt') ergebnis.created++
          else if (result.aktion === 'uebersprungen') ergebnis.skipped++
          else ergebnis.updated++
        } else {
          row._errors = [result.error ?? 'Übertragung fehlgeschlagen']
          row._valid = false
          ergebnis.failed++
        }
      }

      uploading.value = false
      return ergebnis
    }

    function stopUpload(): void {
      uploadCancelled.value = true
    }

    return {
      rows,
      uploading,
      uploadProgress,
      uploadTotal,
      lookupLoading,
      lookupLoaded,
      totalCount,
      validCount,
      errorCount,
      sentCount,
      setRows,
      updateRow,
      deleteRow,
      clear,
      resolveAndValidate,
      loadLookup,
      uploadAll,
      stopUpload,
    }
  })
}
