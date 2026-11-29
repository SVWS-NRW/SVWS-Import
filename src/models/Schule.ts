export interface Schuljahresabschnitt {
  id: number
  schuljahr: number  // z.B. 2022 für das Schuljahr 2022/23
  abschnitt: number  // 1 = 1. Halbjahr, 2 = 2. Halbjahr
  idVorigerAbschnitt?: number | null
  idFolgeAbschnitt?: number | null
}

export interface SchuleStammdaten {
  idSchuljahresabschnitt: number         // ID des aktuellen Abschnitts
  abschnitte: Schuljahresabschnitt[]
  schulform?: string                     // z.B. "GE", "GY", "BK"
  [key: string]: unknown
}

/** Richtung, in der der SVWS-Server einen Abschnitt anlegen kann (entspricht dem Endpunktpfad) */
export type AbschnittRichtung = 'vor-erstem' | 'nach-letztem'

/** Mehr Abschnitte hinter dem aktuellen lässt der SVWS-Server nicht zu */
export const MAX_ABSCHNITTE_NACH_AKTUELLEM = 3

export function schuljahrLabel(startJahr: number): string {
  return `${startJahr}/${String(startJahr + 1).slice(-2)}`
}

export function abschnittLabel(sja: Pick<Schuljahresabschnitt, 'schuljahr' | 'abschnitt'>): string {
  return `${schuljahrLabel(sja.schuljahr)} – ${sja.abschnitt}. Halbjahr`
}

export function vergleicheAbschnitte(a: Schuljahresabschnitt, b: Schuljahresabschnitt): number {
  return a.schuljahr !== b.schuljahr ? a.schuljahr - b.schuljahr : a.abschnitt - b.abschnitt
}

/** Die zeitlich direkt benachbarten Abschnitte – nur auf diese kann die Schule umgeschaltet werden */
export function nachbarAbschnitte(
  vorhandene: Schuljahresabschnitt[],
  idAktuell: number | null,
): { vorheriger: Schuljahresabschnitt | null; naechster: Schuljahresabschnitt | null } {
  const sortiert = [...vorhandene].sort(vergleicheAbschnitte)
  const index = sortiert.findIndex(a => a.id === idAktuell)
  if (index === -1) return { vorheriger: null, naechster: null }
  return { vorheriger: sortiert[index - 1] ?? null, naechster: sortiert[index + 1] ?? null }
}

/**
 * Abschnitte, die der Server voraussichtlich anlegt, in der Reihenfolge des Anlegens.
 * Nur für die Vorschau – Schuljahr und Abschnitt bestimmt der Server.
 */
export function vorschauNeueAbschnitte(
  vorhandene: Schuljahresabschnitt[],
  richtung: AbschnittRichtung,
  anzahl: number,
): { schuljahr: number; abschnitt: number }[] {
  if (vorhandene.length === 0) return []
  const sortiert = [...vorhandene].sort(vergleicheAbschnitte)
  let { schuljahr, abschnitt } = richtung === 'vor-erstem' ? sortiert[0] : sortiert[sortiert.length - 1]

  const neue: { schuljahr: number; abschnitt: number }[] = []
  for (let i = 0; i < anzahl; i++) {
    if (richtung === 'vor-erstem') {
      if (abschnitt > 1) abschnitt--
      else { schuljahr--; abschnitt = 2 }
    } else {
      if (abschnitt < 2) abschnitt++
      else { schuljahr++; abschnitt = 1 }
    }
    neue.push({ schuljahr, abschnitt })
  }
  return neue
}
