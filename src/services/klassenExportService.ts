/** Lädt die Klassentabelle für den Export (mehrere Schuljahresabschnitte) */
import { getApiClient } from './apiClient'
import { fetchJahrgaenge } from './svwsService'
import { fetchLehrerKuerzel } from './zeugnisdruckService'
import {
  baueKlassenExportZeile, sortiereAbschnitte,
  type KlasseExportQuelle, type KlassenExportKataloge,
} from '@/models/KlassenExport'
import type { Schuljahresabschnitt } from '@/models/Schule'

export interface KlassenExportErgebnis {
  zeilen: Record<string, unknown>[]
  /** Meldungen zu Abschnitten oder Katalogen, die nicht geladen werden konnten */
  fehler: string[]
}

async function ladeKataloge(fehler: string[], meldung: (e: unknown) => string): Promise<KlassenExportKataloge> {
  const [jahrgaenge, lehrer] = await Promise.allSettled([fetchJahrgaenge(), fetchLehrerKuerzel()])
  if (jahrgaenge.status === 'rejected') fehler.push(`Jahrgänge nicht geladen, Jahrgang erscheint als ID: ${meldung(jahrgaenge.reason)}`)
  if (lehrer.status === 'rejected') fehler.push(`Lehrkräfte nicht geladen, Klassenleitung erscheint als ID: ${meldung(lehrer.reason)}`)
  return {
    jahrgaenge: new Map(jahrgaenge.status === 'fulfilled' ? jahrgaenge.value.map(j => [j.id, j.kuerzel]) : []),
    lehrer: lehrer.status === 'fulfilled' ? lehrer.value : new Map(),
  }
}

/**
 * Lädt die Klassen aller gewählten Abschnitte nacheinander. Ein Abschnitt, der nicht lädt, wird gemeldet;
 * die übrigen werden trotzdem exportiert.
 */
export async function ladeKlassenExport(
  abschnitte: Schuljahresabschnitt[],
  meldung: (e: unknown) => string,
  fortschritt?: (erledigt: number, gesamt: number) => void,
): Promise<KlassenExportErgebnis> {
  const fehler: string[] = []
  const kataloge = await ladeKataloge(fehler, meldung)
  const zeilen: Record<string, unknown>[] = []
  const sortiert = sortiereAbschnitte(abschnitte)
  let erledigt = 0
  for (const abschnitt of sortiert) {
    fortschritt?.(erledigt, sortiert.length)
    try {
      const antwort = await getApiClient().get<KlasseExportQuelle[]>(`/klassen/details/abschnitt/${abschnitt.id}`)
      const klassen = Array.isArray(antwort.data) ? antwort.data : []
      klassen
        .sort((a, b) => (a.sortierung ?? 0) - (b.sortierung ?? 0) || (a.kuerzel ?? '').localeCompare(b.kuerzel ?? '', 'de'))
        .forEach(k => zeilen.push(baueKlassenExportZeile(k, abschnitt, kataloge)))
    } catch (e) {
      fehler.push(`Abschnitt ${abschnitt.schuljahr}/${abschnitt.abschnitt}: ${meldung(e)}`)
    }
    fortschritt?.(++erledigt, sortiert.length)
  }
  return { zeilen, fehler }
}
