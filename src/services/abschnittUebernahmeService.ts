/**
 * Übernimmt Klassen und Abteilungen in einen neuen Schuljahresabschnitt. Der SVWS-Server legt nur
 * den Abschnitt selbst an und bietet keine Kopierfunktion. Schüler werden nicht zugeordnet.
 */
import { getApiClient } from './apiClient'
import { toAppError } from './errorService'
import { fetchKlassenDetails } from './svwsService'
import type { Schuljahresabschnitt } from '@/models/Schule'
import {
  type AbteilungQuelle,
  type KlasseQuelle,
  istKlassenwechsel,
  planeKlassen,
  klasseUebernahmePayload,
  abteilungUebernahmePayload,
} from '@/models/AbschnittUebernahme'

export interface UebernahmeOptionen {
  klassen: boolean
  abteilungen: boolean
}

export interface UebernahmeErgebnis {
  klassen: number
  abteilungen: number
  fehler: string[]
  hinweise: string[]
}

export async function fetchKlassenFuerUebernahme(idAbschnitt: number): Promise<KlasseQuelle[]> {
  return await fetchKlassenDetails(idAbschnitt) as unknown as KlasseQuelle[]
}

export async function fetchAbteilungen(idAbschnitt: number): Promise<AbteilungQuelle[]> {
  try {
    const response = await getApiClient().get(`/schule/abteilungen/${idAbschnitt}`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error: unknown) {
    // Laut API-Beschreibung 404, wenn es keine Einträge gibt
    if ((error as { response?: { status?: number } })?.response?.status === 404) return []
    throw error
  }
}

const kuerzelKey = (kuerzel: string | null) => (kuerzel ?? '').trim().toLowerCase()

export async function uebernehmeInAbschnitt(
  idQuelle: number,
  ziel: Schuljahresabschnitt,
  optionen: UebernahmeOptionen,
  schulform: string | null,
): Promise<UebernahmeErgebnis> {
  const ergebnis: UebernahmeErgebnis = { klassen: 0, abteilungen: 0, fehler: [], hinweise: [] }
  const melde = (was: string, error: unknown) => ergebnis.fehler.push(`${was}: ${toAppError(error).messageUser}`)

  let quellKlassen: KlasseQuelle[]
  let quellAbteilungen: AbteilungQuelle[]
  try {
    quellKlassen = await fetchKlassenFuerUebernahme(idQuelle)
    quellAbteilungen = optionen.abteilungen ? await fetchAbteilungen(idQuelle) : []
  } catch (error: unknown) {
    melde('Daten des vorherigen Abschnitts konnten nicht geladen werden', error)
    return ergebnis
  }

  // Alte → neue Klassen-ID für die Zuordnungen der Abteilungen
  const neueKlassenIds = new Map<number, number>()

  if (optionen.klassen) {
    const { plan, hinweise } = planeKlassen(quellKlassen, istKlassenwechsel(ziel, schulform))
    ergebnis.hinweise.push(...hinweise)
    for (const eintrag of plan) {
      const name = `Klasse ${eintrag.quelle.kuerzel ?? eintrag.quelle.id}`
      let id: number
      try {
        const response = await getApiClient().post('/klassen/create', klasseUebernahmePayload(eintrag, ziel.id, schulform))
        id = response.data.id
        neueKlassenIds.set(eintrag.quelle.id, id)
        ergebnis.klassen++
      } catch (error: unknown) {
        melde(name, error)
        continue
      }
      if (eintrag.idsKlassenleitung.length > 0) {
        try {
          await getApiClient().patch(`/klassen/${id}`, { klassenLeitungen: eintrag.idsKlassenleitung })
        } catch (error: unknown) {
          melde(`${name} angelegt, Klassenleitung fehlt`, error)
        }
      }
    }
  } else if (quellAbteilungen.length > 0) {
    // Ohne Klassenübernahme nur Klassen zuordnen, die es im neuen Abschnitt schon mit gleichem Kürzel gibt
    try {
      const vorhandene = new Map((await fetchKlassenFuerUebernahme(ziel.id)).map(k => [kuerzelKey(k.kuerzel), k.id]))
      for (const q of quellKlassen) {
        const id = vorhandene.get(kuerzelKey(q.kuerzel))
        if (id !== undefined) neueKlassenIds.set(q.id, id)
      }
    } catch (error: unknown) {
      melde('Klassen des neuen Abschnitts konnten nicht geladen werden', error)
    }
  }

  let ohneZuordnung = 0
  for (const abteilung of quellAbteilungen) {
    const name = `Abteilung ${abteilung.bezeichnung}`
    let idAbteilung: number
    try {
      const response = await getApiClient().post(`/schule/abteilungen/${ziel.id}`, abteilungUebernahmePayload(abteilung))
      idAbteilung = response.data.id
      ergebnis.abteilungen++
    } catch (error: unknown) {
      melde(name, error)
      continue
    }
    for (const zuordnung of abteilung.klassenzuordnungen ?? []) {
      const idKlasse = neueKlassenIds.get(zuordnung.idKlasse)
      if (idKlasse === undefined) {
        ohneZuordnung++
        continue
      }
      try {
        await getApiClient().post('/schule/abteilungen/klassenzuordnung', { idAbteilung, idKlasse })
      } catch (error: unknown) {
        melde(`${name}: Klassenzuordnung`, error)
      }
    }
  }
  if (ohneZuordnung > 0) {
    ergebnis.hinweise.push(`${ohneZuordnung} Klassenzuordnungen von Abteilungen wurden nicht übernommen, weil die Klassen im neuen Abschnitt fehlen.`)
  }

  return ergebnis
}
