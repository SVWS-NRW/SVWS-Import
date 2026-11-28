import { acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchTelefonarten,
  createTelefonart,
  fetchSchuelerTelefone,
  createSchuelerTelefon,
  patchSchuelerTelefon,
  type UploadResult,
} from '@/services/svwsService'
import type { ImportDaten } from '@/models/SchuelerImportZeile'
import {
  TELEFONART_MAX_LAENGE,
  type SchuelerTelefonImportRow,
  type TelefonartEntscheidung,
  type NeueTelefonart,
} from '@/models/SchuelerTelefon'
import { defineEintragStore } from '@/stores/eintragImport'
import { buildKatalogVerzeichnis, type KatalogEintrag } from '@/utils/schuelerAbgleich'
import { pruefeTelefon, vergleichsnummer } from '@/utils/telefonPruefung'

/** Katalog der Schule, für die Auswahl im Dialog und die Prüfung der Zeilen */
const telefonarten = ref<KatalogEintrag[]>([])
const katalog = computed(() => buildKatalogVerzeichnis(telefonarten.value))
export const telefonartOptionen = computed(() =>
  telefonarten.value
    .map(a => ({ id: a.id, label: a.namen[0] ?? `ID ${a.id}` }))
    .sort((a, b) => a.label.localeCompare(b.label, 'de')),
)
/** Anzahl der seit dem Zurücksetzen angelegten Telefonarten, für die Ergebnismeldung */
export const angelegteTelefonarten = ref(0)

const offeneZeilen = () => (useTelefoneStore().rows as SchuelerTelefonImportRow[]).filter(r => !r._sent)

export function neueTelefonarten(rows: SchuelerTelefonImportRow[]): NeueTelefonart[] {
  const gruppen = new Map<string, NeueTelefonart>()
  for (const row of rows) {
    if (row._sent || !row._neueArt) continue
    const gruppe = gruppen.get(row._neueArt)
    if (gruppe) gruppe.anzahl++
    else gruppen.set(row._neueArt, { schluessel: row._neueArt, bezeichnung: row.telefonart.trim(), anzahl: 1 })
  }
  return [...gruppen.values()]
}

export function telefonartEntscheidungen(rows: SchuelerTelefonImportRow[]): Map<string, TelefonartEntscheidung> {
  return new Map(rows.flatMap(r =>
    r._neueArt && r._entscheidung?.schluessel === r._neueArt ? [[r._neueArt, r._entscheidung.wahl] as const] : [],
  ))
}

/** Ersetzt alle Entscheidungen zur geladenen Datei */
export function setTelefonartEntscheidungen(neu: Map<string, TelefonartEntscheidung>): void {
  for (const row of offeneZeilen()) {
    const wahl = row._neueArt ? neu.get(row._neueArt) : undefined
    const zuLang = wahl?.typ === 'anlegen' && row.telefonart.trim().length > TELEFONART_MAX_LAENGE
    row._entscheidung = wahl && !zuLang ? { schluessel: row._neueArt!, wahl } : null
  }
  useTelefoneStore().resolveAndValidate()
}

/** Legt eine freigegebene Telefonart erst unmittelbar vor der ersten Nummer an, die sie braucht */
async function mitTelefonart(daten: ImportDaten, sende: (fertig: ImportDaten) => Promise<UploadResult>): Promise<UploadResult> {
  const { neueTelefonart, ...rest } = daten
  if (typeof neueTelefonart !== 'string') return sende(rest)
  const zeilen = offeneZeilen().filter(r => r._neueArt === neueTelefonart)
  const bezeichnung = zeilen[0]?.telefonart.trim() ?? neueTelefonart
  const art = await createTelefonart(bezeichnung)
  if ('error' in art) return { success: false, error: `Telefonart konnte nicht angelegt werden: ${art.error}` }
  telefonarten.value.push({ id: art.id, namen: [bezeichnung] })
  angelegteTelefonarten.value++
  // Auch nicht ausgewählte Zeilen verweisen jetzt auf die vorhandene Telefonart
  for (const row of zeilen) row._neueArt = null
  return sende({ ...rest, idTelefonArt: art.id })
}

export const useTelefoneStore = defineEintragStore<'telefone', SchuelerTelefonImportRow, true>('telefone', {
  ladeKataloge: async () => {
    telefonarten.value = (await fetchTelefonarten()).map(a => ({ id: a.id, namen: [a.bezeichnung] }))
    return true
  },
  pruefe: (row) => pruefeTelefon(row, katalog.value),
  schluessel: (daten) => typeof daten.telefonnummer === 'string' ? vergleichsnummer(daten.telefonnummer) : null,
  doppelt: { feld: 'telefonnummer', text: 'Diese Telefonnummer steht für den Schüler mehrfach in der Datei' },
  mehrdeutig: 'Die Telefonnummer ist beim Schüler mehrfach vorhanden – bitte im SVWS-Client ändern',
  suche: async (idSchueler, daten) => {
    const nummer = vergleichsnummer(String(daten.telefonnummer))
    let treffer = (await fetchSchuelerTelefone(idSchueler)).filter(t => vergleichsnummer(t.telefonnummer) === nummer)
    // Dieselbe Nummer kann unter mehreren Arten stehen; dann entscheidet die Art
    if (treffer.length > 1) {
      const gleicheArt = treffer.filter(t => t.idTelefonArt === daten.idTelefonArt)
      if (gleicheArt.length > 0) treffer = gleicheArt
    }
    if (treffer.length === 0) return { art: 'keiner' }
    if (treffer.length > 1) return { art: 'mehrdeutig' }
    return {
      art: 'einer',
      ueberschreibe: (neu) => mitTelefonart(neu, (fertig) => patchSchuelerTelefon(treffer[0].id, fertig)),
    }
  },
  legeAn: (idSchueler, daten) => mitTelefonart(daten, (fertig) => createSchuelerTelefon(idSchueler, fertig)),
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useTelefoneStore, import.meta.hot))
}
