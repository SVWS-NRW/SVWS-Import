/** Import der Abiturdaten: ein Eintrag je Schüler */
import { acceptHMRUpdate } from 'pinia'
import {
  fetchFaecher,
  fetchSchuelerAbitur,
  fetchSchuelerLernabschnittsliste,
  putSchuelerAbitur,
  type LernabschnittListeEintrag,
} from '@/services/svwsService'
import type { AbiturAbschnitt, AbiturImport, AbiturImportRow, AbiturKataloge, SchuelerAbitur } from '@/models/SchuelerAbitur'
import { vergleicheAbschnitte } from '@/models/Schule'
import { useSchuleStore } from '@/stores/schule'
import { defineEintragStore } from '@/stores/eintragImport'
import { buildAbiturKataloge, pruefeAbitur } from '@/utils/abiturPruefung'
import { baueAbiturdaten } from '@/utils/abiturDaten'
import { fetchLehrerKuerzel } from '@/services/zeugnisdruckService'

/** Schüler-ID → Lernabschnitte; fehlt ein Schüler, konnten sie nicht geladen werden */
const lernabschnitte = new Map<number, LernabschnittListeEintrag[]>()
/** Schüler-ID → Abschnitt der vorhandenen Abiturdaten (null = keiner); fehlt ein Schüler, ist er nicht geladen */
const vorhandeneAbschnitte = new Map<number, number | null>()

/** Der Server nimmt außerhalb des WB nur ein 2. Halbjahr an */
function istAbiturAbschnitt(id: number): boolean {
  const schuleStore = useSchuleStore()
  const a = schuleStore.abschnittForId(id)
  return !!a && (a.abschnitt === 2 || schuleStore.schulform === 'WB')
}

/** Ein vorhandener Abschnitt bleibt: bei Wiederholern gehören die Daten sonst unbemerkt zum falschen Jahr */
function abiturAbschnitt(row: AbiturImportRow): AbiturAbschnitt {
  const letzter = letzterAbschnitt(row)
  if (row._schuelerId === null) return letzter
  const id = vorhandeneAbschnitte.get(row._schuelerId)
  if (id === undefined) return undefined
  if (id === null || !istAbiturAbschnitt(id) || letzter?.id === id) return letzter
  return { id, label: useSchuleStore().labelForId(id), abweichendVon: letzter?.label }
}

/** Letzter Lernabschnitt in einem 2. Halbjahr (am WB der letzte); andere Abschnitte lehnt der Server ab */
function letzterAbschnitt(row: AbiturImportRow): AbiturAbschnitt {
  if (row._schuelerId === null) return undefined
  const liste = lernabschnitte.get(row._schuelerId)
  if (!liste) return undefined
  const schuleStore = useSchuleStore()
  let letzter: LernabschnittListeEintrag | undefined
  for (const l of liste) {
    const a = schuleStore.abschnittForId(l.schuljahresabschnitt)
    const bisher = letzter && schuleStore.abschnittForId(letzter.schuljahresabschnitt)
    if (a && istAbiturAbschnitt(a.id) && (!bisher || vergleicheAbschnitte(a, bisher) > 0)) letzter = l
  }
  if (!letzter) return null
  // Folgt noch ein höherer Jahrgang (z. B. laufendes 1. Halbjahr der Q2 nach Q1.2), fehlt der Abiturabschnitt noch
  const ende = schuleStore.abschnittForId(letzter.schuljahresabschnitt)!
  const spaeterHoeher = liste.some(l => {
    const a = schuleStore.abschnittForId(l.schuljahresabschnitt)
    return a && vergleicheAbschnitte(a, ende) > 0 && l.jahrgang !== letzter!.jahrgang
  })
  if (spaeterHoeher) return null
  const label = schuleStore.labelForId(letzter.schuljahresabschnitt)
  return { id: letzter.schuljahresabschnitt, label: letzter.jahrgang ? `${label} · ${letzter.jahrgang}` : label }
}

const sende = (idSchueler: number, daten: AbiturImport, bestand: SchuelerAbitur | null) =>
  putSchuelerAbitur(baueAbiturdaten(idSchueler, daten, bestand))

export const useAbiturStore = defineEintragStore<'abitur', AbiturImportRow, AbiturKataloge, AbiturImport>('abitur', {
  ladeKataloge: async () => {
    lernabschnitte.clear()
    vorhandeneAbschnitte.clear()
    const schuleStore = useSchuleStore()
    const [faecher, lehrer] = await Promise.all([fetchFaecher(), fetchLehrerKuerzel(), schuleStore.fetch()])
    return buildAbiturKataloge(faecher, schuleStore.schulform, lehrer)
  },
  vorbereiten: async (rows) => {
    const fehlend = [...new Set(rows.map(r => r._schuelerId).filter((id): id is number => id !== null && !(lernabschnitte.has(id) && vorhandeneAbschnitte.has(id))))]
    let naechster = 0
    async function lade(): Promise<void> {
      while (naechster < fehlend.length) {
        const id = fehlend[naechster++]
        try {
          const [liste, bestand] = await Promise.all([fetchSchuelerLernabschnittsliste(id), fetchSchuelerAbitur(id)])
          lernabschnitte.set(id, liste)
          vorhandeneAbschnitte.set(id, bestand?.idSchuljahresabschnitt ?? null)
        } catch {
          // Die Zeile wird als nicht prüfbar markiert; ein erneutes Laden versucht es wieder
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(8, fehlend.length) }, lade))
  },
  pruefe: (row, kataloge) => pruefeAbitur(row, kataloge, abiturAbschnitt(row)),
  schluessel: () => 'abitur',
  doppelt: { feld: 'nachname', text: 'Mehrere Zeilen für denselben Schüler' },
  mehrdeutig: 'Abiturdaten des Schülers nicht eindeutig',
  // PUT ersetzt vollständig: beim Überschreiben werden die vorhandenen Daten mit denen der Datei zusammengeführt
  suche: async (idSchueler) => {
    const bestand = await fetchSchuelerAbitur(idSchueler)
    return bestand
      ? { art: 'einer', ueberschreibe: (daten) => sende(idSchueler, daten, bestand) }
      : { art: 'keiner' }
  },
  legeAn: (idSchueler, daten) => sende(idSchueler, daten, null),
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useAbiturStore, import.meta.hot))
}
