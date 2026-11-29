/** Lädt die Daten für die Steuerdateien des Zeugnisdrucks */
import { getApiClient } from './apiClient'
import { fetchZeugnisAsdKataloge } from './katalogService'
import {
  fetchFaecher, fetchJahrgaenge, fetchKurseFuerAbschnitt, fetchOrteById,
  fetchSchuleStammdaten, fetchUebergangsempfehlungenById,
} from './svwsService'
import { toAppError } from './errorService'
import type {
  ZeugnisFach, ZeugnisKataloge, ZeugnisKlasse, ZeugnisKurs, ZeugnisLehrer,
  ZeugnisLernabschnitt, ZeugnisSchueler, ZeugnisStammdaten,
} from '@/models/Zeugnisdruck'
import { schuljahrLabel, type Schuljahresabschnitt } from '@/models/Schule'

const GLEICHZEITIG = 8

async function get<T>(url: string): Promise<T> {
  return (await getApiClient().get<T>(url)).data
}

async function parallel<T, R>(werte: T[], aufgabe: (wert: T) => Promise<R>): Promise<R[]> {
  const ergebnisse: R[] = new Array(werte.length)
  let naechster = 0
  async function arbeite(): Promise<void> {
    while (naechster < werte.length) {
      const i = naechster++
      ergebnisse[i] = await aufgabe(werte[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(GLEICHZEITIG, werte.length) }, arbeite))
  return ergebnisse
}

export async function fetchZeugnisKlassen(idAbschnitt: number): Promise<ZeugnisKlasse[]> {
  const klassen = await get<ZeugnisKlasse[]>(`/klassen/details/abschnitt/${idAbschnitt}`)
  return [...klassen].sort((a, b) =>
    (a.sortierung ?? 0) - (b.sortierung ?? 0) || (a.kuerzel ?? '').localeCompare(b.kuerzel ?? '', 'de'))
}

export async function fetchLehrerKuerzel(): Promise<Map<number, string>> {
  const lehrer = await get<{ id: number; kuerzel: string }[]>('/lehrer')
  return new Map(lehrer.map(l => [l.id, l.kuerzel]))
}

/**
 * Lernstandsberichte liefert die API nur mit den Daten für das externe Notenmodul (dort „DaZ-Förderung“).
 * Enthalten sind die Schüler des aktuellen Abschnitts.
 */
async function fetchLernstandsberichte(): Promise<Map<number, boolean>> {
  const enm = await get<{ schueler?: { id: number; istDaZFoerderung: boolean }[] }>('/enm/v2/alle')
  return new Map((enm.schueler ?? []).map(s => [s.id, s.istDaZFoerderung]))
}

/** Kataloge, die für alle Klassen gleich sind. Lehrkräfte werden je Klasse nachgeladen. */
export async function ladeZeugnisKataloge(abschnitt: Schuljahresabschnitt): Promise<ZeugnisKataloge> {
  const asd = await fetchZeugnisAsdKataloge(abschnitt.schuljahr)
  const [schule, jahrgaenge, faecher, kurse, orte, religionen, foerderschwerpunkte, uebergang, lernstand] =
    await Promise.all([
      fetchSchuleStammdaten(),
      fetchJahrgaenge(),
      fetchFaecher(),
      fetchKurseFuerAbschnitt(abschnitt.id),
      fetchOrteById(),
      get<{ id: number; bezeichnung: string | null; bezeichnungZeugnis: string | null }[]>('/schule/religionen'),
      get<{ id: number; bezeichnung: string; kuerzelStatistik: string }[]>('/foerderschwerpunkte'),
      fetchUebergangsempfehlungenById(),
      fetchLernstandsberichte().catch(() => null),
    ])

  return {
    schulNr: String(schule.schulNr ?? ''),
    schulOrt: String(schule.ort ?? ''),
    schulBezeichnung: [schule.bezeichnung1, schule.bezeichnung2, schule.bezeichnung3].map(z => String(z ?? '')),
    schuljahr: schuljahrLabel(abschnitt.schuljahr),
    halbjahr: String(abschnitt.abschnitt),
    semester: `${abschnitt.schuljahr}${abschnitt.abschnitt}`,
    jahrgaenge: new Map(jahrgaenge.map(j => [j.id, { kuerzel: j.kuerzel ?? '', statistik: j.kuerzelStatistik ?? '' }])),
    lehrer: new Map(),
    faecher: new Map((faecher as unknown as ZeugnisFach[]).map(f => [f.id, f])),
    kurse: new Map((kurse as unknown as ZeugnisKurs[]).map(k => [k.id, k])),
    orte,
    religionen: new Map(religionen.map(r => [r.id, r.bezeichnungZeugnis || r.bezeichnung || ''])),
    staatsangehoerigkeiten: asd.staatsangehoerigkeiten,
    foerderschwerpunkte: new Map(foerderschwerpunkte.map(f =>
      [f.id, asd.foerderschwerpunkte.get(f.kuerzelStatistik) ?? f.bezeichnung])),
    klassenarten: asd.klassenarten,
    noten: asd.noten,
    uebergangsempfehlungen: uebergang,
    lernstandsberichte: lernstand,
  }
}

/** Ergänzt die Lehrkräfte, die in kataloge.lehrer noch fehlen (Anrede und Titel stehen nur in den Stammdaten) */
export async function ladeZeugnisLehrer(ids: number[], lehrer: Map<number, ZeugnisLehrer>): Promise<void> {
  const fehlend = [...new Set(ids)].filter(id => !lehrer.has(id))
  await parallel(fehlend, async id => {
    lehrer.set(id, await get<ZeugnisLehrer>(`/lehrer/${id}/stammdaten`))
  })
}

export interface ZeugnisSchuelerErgebnis {
  schueler: ZeugnisSchueler[]
  /** Schüler ohne Lernabschnitt im gewählten Schuljahresabschnitt */
  ohneLernabschnitt: string[]
}

/**
 * Lädt die Schüler einer Klasse. Schlägt eine Abfrage fehl, bricht das Laden ab:
 * Eine unvollständige Steuerdatei würde zu falschen Zeugnissen führen.
 */
export async function ladeZeugnisSchueler(
  mitglieder: ZeugnisKlasse['schueler'],
  idAbschnitt: number,
  fortschritt: () => void,
): Promise<ZeugnisSchuelerErgebnis> {
  const sortiert = [...mitglieder].sort((a, b) =>
    a.nachname.localeCompare(b.nachname, 'de') || a.vorname.localeCompare(b.vorname, 'de'))
  const ohneLernabschnitt: string[] = []

  const ergebnisse = await parallel(sortiert, async ({ id, nachname, vorname }) => {
    try {
      const [stammdaten, lernabschnitte, schulbesuch] = await Promise.all([
        get<ZeugnisStammdaten>(`/schueler/${id}/stammdaten`),
        get<ZeugnisLernabschnitt[]>(`/schueler/lernabschnittsdaten/${id}/${idAbschnitt}`),
        get<{ idUebergangsempfehlungGrundschule?: number | null }>(`/schueler/${id}/schulbesuch`),
      ])
      const lernabschnitt = lernabschnitte.find(l => l.wechselNr === 0)
      if (!lernabschnitt) {
        ohneLernabschnitt.push(`${nachname}, ${vorname}`)
        return null
      }
      return { stammdaten, lernabschnitt, idUebergangsempfehlung: schulbesuch.idUebergangsempfehlungGrundschule ?? null }
    } catch (e) {
      throw new Error(`${nachname}, ${vorname}: ${toAppError(e).messageUser}`)
    } finally {
      fortschritt()
    }
  })

  return {
    schueler: ergebnisse.filter((s): s is ZeugnisSchueler => s !== null),
    ohneLernabschnitt,
  }
}
