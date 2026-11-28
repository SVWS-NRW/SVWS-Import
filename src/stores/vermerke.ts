import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchSchuelerAktuell,
  fetchVermerkarten,
  fetchSchuelerVermerke,
  createSchuelerVermerk,
  createVermerkart,
} from '@/services/svwsService'
import {
  VERMERKART_MAX_LAENGE,
  type SchuelerVermerkImportRow,
  type VermerkartEntscheidung,
  type NeueVermerkart,
} from '@/models/SchuelerVermerk'
import { normalisiereDatum } from '@/utils/csvParser'
import {
  norm,
  buildSchuelerVerzeichnis,
  buildKatalogVerzeichnis,
  pruefeSchueler,
  resolveKatalogEintrag,
  type KatalogEintrag,
  type SchuelerVerzeichnis,
} from '@/utils/schuelerAbgleich'

/** Umgang mit Vermerken, die beim Schüler mit gleicher Vermerkart und gleichem Text vorhanden sind */
export type VermerkDuplikatModus = 'ueberspringen' | 'neu'

export interface VermerkUploadErgebnis {
  sent: number
  skipped: number
  failed: number
  neueVermerkarten: number
}

/** Zeilenumbrüche und Randzeichen sollen beim Vergleich der Texte keine Rolle spielen */
const vergleichstext = (v: string | null | undefined) => (v ?? '').replace(/\r\n?/g, '\n').trim()

export const useVermerkeStore = defineStore('vermerke', () => {
  const rows = ref<SchuelerVermerkImportRow[]>([])
  const uploading = ref(false)
  const uploadProgress = ref(0)
  const uploadTotal = ref(0)
  const uploadCancelled = ref(false)

  const schueler = ref<SchuelerVerzeichnis | null>(null)
  const vermerkarten = ref<KatalogEintrag[]>([])
  const katalog = computed(() => buildKatalogVerzeichnis(vermerkarten.value))
  /** Auswahl für die Zuordnung unbekannter Vermerkarten */
  const vermerkartOptionen = computed(() =>
    vermerkarten.value
      .map(a => ({ id: a.id, label: a.namen[0] ?? `ID ${a.id}` }))
      .sort((a, b) => a.label.localeCompare(b.label, 'de')),
  )
  /** Gelten nur für die geladene Datei: Eine neue Datei braucht eine neue Bestätigung */
  const entscheidungen = ref<Map<string, VermerkartEntscheidung>>(new Map())
  const lookupLoaded = ref(false)
  const lookupLoading = ref(false)

  const totalCount = computed(() => rows.value.length)
  const validCount = computed(() => rows.value.filter(r => r._valid && !r._sent).length)
  const errorCount = computed(() => rows.value.filter(r => !r._valid && !r._sent).length)
  const sentCount  = computed(() => rows.value.filter(r => r._sent).length)

  const neueVermerkarten = computed<NeueVermerkart[]>(() => {
    const gruppen = new Map<string, NeueVermerkart>()
    for (const row of rows.value) {
      if (row._sent || !row._neueArt) continue
      const gruppe = gruppen.get(row._neueArt)
      if (gruppe) gruppe.anzahl++
      else gruppen.set(row._neueArt, { schluessel: row._neueArt, bezeichnung: row.vermerkart.trim(), anzahl: 1 })
    }
    return [...gruppen.values()]
  })

  async function loadLookup(force = false): Promise<{ error?: string }> {
    if (lookupLoaded.value && !force) return {}
    lookupLoading.value = true
    try {
      const [schuelerList, arten] = await Promise.all([fetchSchuelerAktuell(true), fetchVermerkarten()])
      schueler.value = buildSchuelerVerzeichnis(schuelerList)
      vermerkarten.value = arten.map(a => ({ id: a.id, namen: [a.bezeichnung] }))
      // Zuordnungen auf inzwischen gelöschte Vermerkarten verwerfen
      for (const [schluessel, e] of entscheidungen.value) {
        if (e.typ === 'zuordnen' && !arten.some(a => a.id === e.id)) entscheidungen.value.delete(schluessel)
      }
      lookupLoaded.value = true
      return {}
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Fehler beim Laden der Daten' }
    } finally {
      lookupLoading.value = false
    }
  }

  function resolveAndValidate(): void {
    for (const row of rows.value) {
      if (row._sent) continue
      const fehler = pruefeSchueler(row, lookupLoaded.value ? schueler.value : null)
      const mitArt = !!(row.vermerkartId.trim() || row.vermerkart.trim())
      if (!mitArt) fehler.push({ feld: 'vermerkart', text: 'Vermerkart fehlt' })
      if (!row.bemerkung.trim()) fehler.push({ feld: 'bemerkung', text: 'Vermerktext fehlt' })

      row._idVermerkart = null
      row._neueArt = null
      if (lookupLoaded.value && mitArt) {
        const name = norm(row.vermerkart)
        // Neu ist nur ein unbekannter Name; eine unbekannte ID bleibt ein Fehler
        if (!row.vermerkartId.trim() && !katalog.value.nachName.has(name)) {
          row._neueArt = name
          const entscheidung = entscheidungen.value.get(name)
          if (entscheidung?.typ === 'zuordnen') row._idVermerkart = entscheidung.id
          else if (!entscheidung) fehler.push({ feld: 'vermerkart', text: `Neue Vermerkart „${row.vermerkart.trim()}" – bitte über „Prüfen“ entscheiden` })
        } else {
          const treffer = resolveKatalogEintrag(katalog.value, row.vermerkartId, row.vermerkart, 'Vermerkart', { id: 'vermerkartId', name: 'vermerkart' })
          if ('id' in treffer) row._idVermerkart = treffer.id
          else fehler.push(treffer)
        }
      }

      row._result = undefined
      row._errors = fehler.map(f => f.text)
      row._fehlerFelder = [...new Set(fehler.map(f => f.feld))]
      row._valid = fehler.length === 0
    }
  }

  /** Ersetzt alle Entscheidungen. „anlegen“ setzt die Datenschutzbestätigung im Dialog voraus. */
  function setEntscheidungen(neu: Map<string, VermerkartEntscheidung>): void {
    const gueltig = [...neu].filter(([schluessel, e]) =>
      e.typ !== 'anlegen' || (neueVermerkarten.value.find(n => n.schluessel === schluessel)?.bezeichnung.length ?? Infinity) <= VERMERKART_MAX_LAENGE,
    )
    entscheidungen.value = new Map(gueltig)
    resolveAndValidate()
  }

  function setRows(newRows: SchuelerVermerkImportRow[]): void {
    entscheidungen.value = new Map()
    rows.value = newRows
    resolveAndValidate()
  }

  function updateRow(id: string, changes: Partial<SchuelerVermerkImportRow>): void {
    const row = rows.value.find(r => r._id === id)
    if (!row) return
    Object.assign(row, changes)
    if ('geburtsdatum' in changes) row.geburtsdatum = normalisiereDatum(row.geburtsdatum.trim())
    resolveAndValidate()
  }

  function deleteRow(id: string): void {
    rows.value = rows.value.filter(r => r._id !== id)
    resolveAndValidate()
  }

  function clear(): void {
    rows.value = []
    entscheidungen.value = new Map()
  }

  async function uploadAll(selectedIds: Set<string> | undefined, modus: VermerkDuplikatModus): Promise<VermerkUploadErgebnis> {
    const toSend = rows.value.filter(r =>
      r._valid && !r._sent && (selectedIds === undefined || selectedIds.has(r._id)),
    )
    uploading.value = true
    uploadProgress.value = 0
    uploadTotal.value = toSend.length
    uploadCancelled.value = false
    const ergebnis: VermerkUploadErgebnis = { sent: 0, skipped: 0, failed: 0, neueVermerkarten: 0 }

    // Neue Vermerkarten entstehen erst unmittelbar vor dem ersten Vermerk, der sie braucht
    const bezeichnungen = new Map(neueVermerkarten.value.map(n => [n.schluessel, n.bezeichnung]))
    const angelegt = new Map<string, { id: number } | { error: string }>()

    async function legeVermerkartAn(schluessel: string): Promise<{ id: number } | { error: string }> {
      let ergebnisArt = angelegt.get(schluessel)
      if (ergebnisArt) return ergebnisArt
      const bezeichnung = bezeichnungen.get(schluessel) ?? schluessel
      ergebnisArt = await createVermerkart(bezeichnung)
      angelegt.set(schluessel, ergebnisArt)
      if ('id' in ergebnisArt) {
        vermerkarten.value.push({ id: ergebnisArt.id, namen: [bezeichnung] })
        entscheidungen.value.delete(schluessel)
        // Auch nicht ausgewählte Zeilen verweisen jetzt auf die vorhandene Vermerkart
        for (const r of rows.value) {
          if (!r._sent && r._neueArt === schluessel) {
            r._idVermerkart = ergebnisArt.id
            r._neueArt = null
          }
        }
      }
      return ergebnisArt
    }

    const fail = (row: SchuelerVermerkImportRow, msg: string) => {
      row._errors = [msg]
      row._result = undefined
      row._valid = false
      ergebnis.failed++
    }

    for (const row of toSend) {
      if (uploadCancelled.value) break
      uploadProgress.value++
      const idSchueler = row._schuelerId
      let idVermerkart = row._idVermerkart
      if (idSchueler !== null && idVermerkart === null && row._neueArt && entscheidungen.value.get(row._neueArt)?.typ === 'anlegen') {
        const art = await legeVermerkartAn(row._neueArt)
        if ('error' in art) { fail(row, `Vermerkart konnte nicht angelegt werden – ${art.error}`); continue }
        idVermerkart = art.id
      } else if (idVermerkart === null && row._neueArt) {
        // Zeile mit derselben, in diesem Lauf bereits angelegten Vermerkart
        const art = angelegt.get(row._neueArt)
        if (art && 'id' in art) idVermerkart = art.id
      }
      if (idSchueler === null || idVermerkart === null) { fail(row, 'Schüler oder Vermerkart nicht zugeordnet'); continue }

      if (modus === 'ueberspringen') {
        // Je Zeile neu laden, damit auch doppelte Zeilen derselben Datei erkannt werden
        try {
          const vorhanden = await fetchSchuelerVermerke(idSchueler)
          if (vorhanden.some(v => v.idVermerkart === idVermerkart && vergleichstext(v.bemerkung) === vergleichstext(row.bemerkung))) {
            // Nicht als gesendet markieren: die Zeile kann mit dem anderen Modus erneut gesendet werden
            row._errors = ['Gleicher Vermerk ist beim Schüler bereits vorhanden — übersprungen']
            row._result = 'uebersprungen'
            ergebnis.skipped++
            continue
          }
        } catch (e) {
          fail(row, `Vorhandene Vermerke konnten nicht geladen werden: ${e instanceof Error ? e.message : ''}`)
          continue
        }
      }

      const result = await createSchuelerVermerk(idSchueler, idVermerkart, row.bemerkung.trim())
      if (!result.success) { fail(row, result.error ?? 'Anlegen fehlgeschlagen'); continue }
      row._errors = []
      row._result = undefined
      row._sent = true
      ergebnis.sent++
    }

    ergebnis.neueVermerkarten = [...angelegt.values()].filter(a => 'id' in a).length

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
    entscheidungen,
    neueVermerkarten,
    vermerkartOptionen,
    setEntscheidungen,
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

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useVermerkeStore, import.meta.hot))
}
