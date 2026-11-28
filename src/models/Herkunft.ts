/** Auflösung der Angaben zur Herkunft eines Schülers gegen die ASD-Kataloge aus allinone.json */

export interface HerkunftHistorie {
  id: number
  schluessel: string
  kuerzel: string
  gueltigVon: number | null
  gueltigBis: number | null
}

export interface HerkunftKatalogEintrag {
  bezeichner: string
  historie: HerkunftHistorie[]
}

export interface HerkunftKataloge {
  /** Versetzungsarten (Feld „Versetzung“ im Webclient) */
  herkunftsarten: HerkunftKatalogEintrag[]
  /** Schulformen sonstiger Schulen */
  herkunftSchulform: HerkunftKatalogEintrag[]
  /** Herkunft ohne vorherigen Schulbesuch */
  herkunftSonstige: HerkunftKatalogEintrag[]
}

/**
 * Welches API-Feld „vorigeAllgHerkunft“ füllt, hängt von der vorherigen Schule ab:
 * - ohne Schule: sonstige Herkunft (der Server entfernt dabei eine gespeicherte vorherige Schule)
 * - sonstige Schule (Statistik-Schulnummer 9…): deren Schulform
 * - übrige Schulen: nichts, die Schulform leitet der Server aus der Schule ab
 */
export type HerkunftZiel = 'sonstige' | 'schulform' | 'abgeleitet'

export function herkunftZiel(schulnummer: string): HerkunftZiel {
  const nr = schulnummer.trim()
  if (!nr) return 'sonstige'
  return nr.startsWith('9') ? 'schulform' : 'abgeleitet'
}

/** Schlüssel, die für mehrere Einträge stehen und trotzdem eine feste Bedeutung bekommen */
const STANDARD_JE_SCHLUESSEL: Record<string, string> = { '11': 'VERSETZUNG' }

/** Schuljahr zu einem ISO-Datum (Beginn am 1. August) oder null */
export function schuljahrZuDatum(isoDatum: string): number | null {
  const treffer = /^(\d{4})-(\d{2})-\d{2}$/.exec(isoDatum.trim())
  if (!treffer) return null
  return Number(treffer[2]) >= 8 ? Number(treffer[1]) : Number(treffer[1]) - 1
}

/**
 * Löst Kürzel, eindeutigen Schlüssel oder Katalog-ID zur ID auf, die im Schuljahr gültig ist.
 * Ohne Schuljahr zählt der aktuelle Stand. Liefert null, wenn der Wert unbekannt oder mehrdeutig ist.
 */
export function resolveHerkunftId(
  katalog: HerkunftKatalogEintrag[],
  raw: string,
  schuljahr: number | null,
): number | null {
  const gesucht = raw.trim().toLowerCase()
  if (!gesucht) return null
  const gueltig = katalog.flatMap(eintrag =>
    eintrag.historie
      .filter(h => schuljahr === null
        ? h.gueltigBis === null
        : (h.gueltigVon ?? -Infinity) <= schuljahr && schuljahr <= (h.gueltigBis ?? Infinity))
      .map(h => ({ ...h, bezeichner: eintrag.bezeichner })),
  )

  const nachKuerzel = gueltig.find(h => h.kuerzel.toLowerCase() === gesucht)
  if (nachKuerzel) return nachKuerzel.id

  const nachSchluessel = gueltig.filter(h => h.schluessel.toLowerCase() === gesucht)
  if (nachSchluessel.length === 1) return nachSchluessel[0].id
  if (nachSchluessel.length > 1) {
    return nachSchluessel.find(h => h.bezeichner === STANDARD_JE_SCHLUESSEL[gesucht])?.id ?? null
  }

  return gueltig.find(h => String(h.id) === gesucht)?.id ?? null
}

/** ID → Kürzel über alle Historien-Einträge (für den Export) */
export function herkunftKuerzelById(katalog: HerkunftKatalogEintrag[]): Map<number, string> {
  return new Map(katalog.flatMap(e => e.historie.map(h => [h.id, h.kuerzel] as const)))
}
