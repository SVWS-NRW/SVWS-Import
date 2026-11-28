/** Gemeinsame Auswertung von Ja/Nein-Angaben aus Importdateien */
export function parseJaNein(raw: string | null | undefined): boolean | null {
  const v = (raw ?? '').trim().toLowerCase()
  if (['j', 'ja', 'true', '1', 'x', 'yes'].includes(v)) return true
  if (['n', 'nein', 'false', '0', 'no'].includes(v)) return false
  return null
}

/**
 * Fehlertexte für ausgefüllte, aber unverständliche Ja/Nein-Angaben. Leere Werte sind kein Fehler.
 * felder: Paare aus Wert und Bezeichnung.
 */
export function jaNeinFehler(felder: [wert: string | null | undefined, label: string][]): string[] {
  return felder
    .filter(([wert]) => !!wert?.trim() && parseJaNein(wert) === null)
    .map(([wert, label]) => `${label}: „${wert!.trim()}“ ist kein J/N-Wert`)
}
