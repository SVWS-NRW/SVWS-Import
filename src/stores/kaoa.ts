import { acceptHMRUpdate } from 'pinia'
import {
  fetchSchuelerLernabschnittsliste,
  fetchSchuelerKAoA,
  createSchuelerKAoA,
  patchSchuelerKAoA,
  type LernabschnittListeEintrag,
} from '@/services/svwsService'
import { fetchKAoAKataloge } from '@/services/katalogService'
import type { KAoAImportRow, KAoAKataloge } from '@/models/SchuelerKAoA'
import { useSchuleStore } from '@/stores/schule'
import { defineEintragStore } from '@/stores/eintragImport'
import { pruefeKAoA, type KAoALernabschnitt } from '@/utils/kaoaPruefung'

/** Schüler-ID → Lernabschnitte; fehlt ein Schüler, konnten sie nicht geladen werden */
const lernabschnitte = new Map<number, LernabschnittListeEintrag[]>()

/** null = kein Lernabschnitt im Schuljahresabschnitt, undefined = unbekannt */
function lernabschnittDerZeile(row: KAoAImportRow): KAoALernabschnitt | null | undefined {
  if (row._schuelerId === null) return undefined
  const liste = lernabschnitte.get(row._schuelerId)
  if (!liste) return undefined
  const idAbschnitt = useSchuleStore().abschnitte
    .find(a => a.schuljahr === Number(row.schuljahr) && a.abschnitt === Number(row.abschnitt))?.id
  // Wie der Server: maßgeblich ist der aktuelle Lernabschnitt (WechselNr 0)
  const treffer = liste.find(l => l.schuljahresabschnitt === idAbschnitt && l.wechselNr === 0)
  return treffer ? { idSchuljahresabschnitt: treffer.schuljahresabschnitt, jahrgang: treffer.jahrgang ?? '' } : null
}

export const useKAoAStore = defineEintragStore<'kaoa', KAoAImportRow, KAoAKataloge>('kaoa', {
  ladeKataloge: async () => {
    lernabschnitte.clear()
    await useSchuleStore().fetch()
    return fetchKAoAKataloge()
  },
  vorbereiten: async (rows) => {
    const fehlend = [...new Set(rows.map(r => r._schuelerId).filter((id): id is number => id !== null && !lernabschnitte.has(id)))]
    let naechster = 0
    async function lade(): Promise<void> {
      while (naechster < fehlend.length) {
        const id = fehlend[naechster++]
        try {
          lernabschnitte.set(id, await fetchSchuelerLernabschnittsliste(id))
        } catch {
          // Die Zeile wird als nicht prüfbar markiert; ein erneutes Laden versucht es wieder
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(8, fehlend.length) }, lade))
  },
  pruefe: (row, kataloge) => {
    const lernabschnitt = lernabschnittDerZeile(row)
    row._jahrgang = lernabschnitt?.jahrgang ?? ''
    const ergebnis = pruefeKAoA(row, kataloge, lernabschnitt)
    if (row._schuelerId !== null && lernabschnitt === undefined) {
      ergebnis.fehler.push({ feld: 'abschnitt', text: 'Lernabschnitte des Schülers konnten nicht geladen werden' })
    }
    return ergebnis
  },
  schluessel: (daten) => daten.idZusatzmerkmal === undefined || daten.idSchuljahresabschnitt === undefined
    ? null
    : `${daten.idSchuljahresabschnitt}|${daten.idZusatzmerkmal}`,
  doppelt: { feld: 'zusatzmerkmal', text: 'Doppelte Zeile für Schüler, Abschnitt und Zusatzmerkmal' },
  mehrdeutig: 'Mehrere Einträge mit diesem Zusatzmerkmal im Abschnitt – bitte im SVWS-Client ändern',
  suche: async (idSchueler, daten) => {
    const treffer = (await fetchSchuelerKAoA(idSchueler)).filter(k =>
      k.idSchuljahresabschnitt === daten.idSchuljahresabschnitt && k.idZusatzmerkmal === daten.idZusatzmerkmal)
    if (treffer.length === 0) return { art: 'keiner' }
    if (treffer.length > 1) return { art: 'mehrdeutig' }
    // Der Abschnitt wird nicht mitgesendet, sonst ordnet der Server den Eintrag neu zu
    return {
      art: 'einer',
      ueberschreibe: ({ idSchuljahresabschnitt: _, ...patch }) => patchSchuelerKAoA(idSchueler, treffer[0].id, patch),
    }
  },
  legeAn: createSchuelerKAoA,
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useKAoAStore, import.meta.hot))
}
