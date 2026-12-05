/** Import der Abiturdaten für die Statistik: ein Eintrag je Schüler */
import { acceptHMRUpdate } from 'pinia'
import {
  fetchFaecher,
  fetchSchuelerAbiturStatistik,
  fetchSchuelerLernabschnittsliste,
  putSchuelerAbiturStatistik,
  type LernabschnittListeEintrag,
} from '@/services/svwsService'
import type { AbiturAbschnitt, AbiturImportRow, AbiturKataloge } from '@/models/SchuelerAbitur'
import { vergleicheAbschnitte } from '@/models/Schule'
import { useSchuleStore } from '@/stores/schule'
import { defineEintragStore } from '@/stores/eintragImport'
import { buildAbiturKataloge, pruefeAbitur } from '@/utils/abiturPruefung'

/** Schüler-ID → Lernabschnitte; fehlt ein Schüler, konnten sie nicht geladen werden */
const lernabschnitte = new Map<number, LernabschnittListeEintrag[]>()

/** Abschnitt des letzten Lernabschnitts des Schülers; dort legt auch der SVWS-Client die Abiturdaten ab (Q2.2) */
function letzterAbschnitt(row: AbiturImportRow): AbiturAbschnitt {
  if (row._schuelerId === null) return undefined
  const liste = lernabschnitte.get(row._schuelerId)
  if (!liste) return undefined
  const schuleStore = useSchuleStore()
  let letzter: LernabschnittListeEintrag | undefined
  for (const l of liste) {
    const a = schuleStore.abschnittForId(l.schuljahresabschnitt)
    const bisher = letzter && schuleStore.abschnittForId(letzter.schuljahresabschnitt)
    if (a && (!bisher || vergleicheAbschnitte(a, bisher) > 0)) letzter = l
  }
  if (!letzter) return null
  const label = schuleStore.labelForId(letzter.schuljahresabschnitt)
  return { id: letzter.schuljahresabschnitt, label: letzter.jahrgang ? `${label} · ${letzter.jahrgang}` : label }
}

export const useAbiturStore = defineEintragStore<'abitur', AbiturImportRow, AbiturKataloge>('abitur', {
  ladeKataloge: async () => {
    lernabschnitte.clear()
    const [faecher] = await Promise.all([fetchFaecher(), useSchuleStore().fetch()])
    return buildAbiturKataloge(faecher)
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
  pruefe: (row, kataloge) => pruefeAbitur(row, kataloge, letzterAbschnitt(row)),
  schluessel: () => 'abitur',
  doppelt: { feld: 'nachname', text: 'Mehrere Zeilen für denselben Schüler' },
  mehrdeutig: 'Abiturdaten des Schülers nicht eindeutig',
  // PUT ersetzt die Abiturdaten vollständig; Anlegen und Überschreiben sind derselbe Aufruf
  suche: async (idSchueler) => (await fetchSchuelerAbiturStatistik(idSchueler))
    ? { art: 'einer', ueberschreibe: (daten) => putSchuelerAbiturStatistik(idSchueler, daten) }
    : { art: 'keiner' },
  legeAn: putSchuelerAbiturStatistik,
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useAbiturStore, import.meta.hot))
}
