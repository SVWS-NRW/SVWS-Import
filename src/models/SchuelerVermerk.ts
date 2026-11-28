/** Maximale Länge der Bezeichnung einer Vermerkart im SVWS-Server */
export const VERMERKART_MAX_LAENGE = 30

/** Entscheidung zu einer Vermerkart, die nicht im Katalog steht; ohne Entscheidung wird nicht importiert */
export type VermerkartEntscheidung =
  | { typ: 'zuordnen'; id: number }
  | { typ: 'anlegen' }

/** Eine in der Datei vorkommende, im Katalog unbekannte Vermerkart */
export interface NeueVermerkart {
  /** Vergleichsschlüssel ohne Groß-/Kleinschreibung */
  schluessel: string
  /** Schreibweise des ersten Vorkommens; unter ihr wird die Vermerkart angelegt */
  bezeichnung: string
  anzahl: number
}

/** Eine Zeile entspricht einem neuen Vermerk zu einem Schüler. */
export interface SchuelerVermerkImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  /** Felder mit Fehlern, für die rote Markierung in der Tabelle */
  _fehlerFelder: string[]
  _sent: boolean
  _result?: 'uebersprungen'
  _schuelerId: number | null
  /** mismatch: Schüler-ID gefunden, aber Name/Geburtsdatum passen nicht dazu */
  _lookupStatus: 'pending' | 'ok' | 'not_found' | 'ambiguous' | 'mismatch'
  /** ID der Vermerkart, null wenn unbekannt oder erst noch anzulegen */
  _idVermerkart: number | null
  /** Vergleichsschlüssel der Vermerkart, wenn sie nicht im Katalog steht */
  _neueArt: string | null
  // Identifikation des Schülers — Schüler-ID hat Vorrang vor Name + Geburtsdatum
  schuelerId: string
  nachname: string
  vorname: string
  geburtsdatum: string
  /** ID der Vermerkart laut Datei (optional) — hat Vorrang vor der Bezeichnung */
  vermerkartId: string
  vermerkart: string
  bemerkung: string
  /** Nur Anzeige: Der SVWS-Server setzt beim Anlegen immer das heutige Datum */
  datum: string
}
