/**
 * Zentrale Festlegung, welcher Benutzer welche Bereiche der App nutzen darf.
 *
 * Aktuell ist die App Administratoren vorbehalten. Sollen später z. B. Exporte für Benutzer mit
 * bestimmten Rechten freigegeben werden, wird nur ermittleBereiche() erweitert. Anmeldung,
 * Router und Navigation richten sich nach dem Ergebnis.
 *
 * Das ist nur eine Sperre der Oberfläche: Was ein Benutzer tatsächlich lesen oder ändern darf,
 * entscheidet der SVWS-Server.
 */
export type AppBereich = 'import' | 'export'

/** Ausschnitt der Daten des angemeldeten Benutzers (/benutzer/angemeldet/daten) */
export interface BenutzerRechte {
  istAdmin?: boolean
  /** IDs der direkt zugeordneten Benutzerkompetenzen */
  kompetenzen?: number[]
  gruppen?: { istAdmin?: boolean; kompetenzen?: number[] }[]
}

/** Administrator ist, wer es selbst oder über eine seiner Benutzergruppen ist */
export function istAdministrator(benutzer: BenutzerRechte): boolean {
  return benutzer.istAdmin === true || (benutzer.gruppen ?? []).some(g => g.istAdmin === true)
}

export function ermittleBereiche(benutzer: BenutzerRechte): AppBereich[] {
  return istAdministrator(benutzer) ? ['import', 'export'] : []
}
