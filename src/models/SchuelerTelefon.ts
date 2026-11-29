import type { SchuelerImportZeile } from '@/models/SchuelerImportZeile'

/** Maximale Längen im SVWS-Server */
export const TELEFONNUMMER_MAX_LAENGE = 20
export const TELEFON_BEMERKUNG_MAX_LAENGE = 50
export const TELEFONART_MAX_LAENGE = 30

/** Entscheidung zu einer Telefonart, die nicht im Katalog steht; ohne Entscheidung wird nicht importiert */
export type TelefonartEntscheidung =
  | { typ: 'zuordnen'; id: number }
  | { typ: 'anlegen' }

/** Eine in der Datei vorkommende, im Katalog unbekannte Telefonart */
export interface NeueTelefonart {
  /** Vergleichsschlüssel ohne Groß-/Kleinschreibung */
  schluessel: string
  /** Schreibweise des ersten Vorkommens; unter ihr wird die Telefonart angelegt */
  bezeichnung: string
  anzahl: number
}

/** Eine Zeile entspricht einer Telefonnummer eines Schülers. */
export interface SchuelerTelefonImportRow extends SchuelerImportZeile {
  /** ID der Telefonart laut Datei (optional) — hat Vorrang vor der Bezeichnung */
  telefonartId: string
  telefonart: string
  telefonnummer: string
  bemerkung: string
  /** Für die Weitergabe gesperrt (J/N) */
  gesperrt: string
  sortierung: string
  /** Vergleichsschlüssel der Telefonart, wenn sie nicht im Katalog steht */
  _neueArt: string | null
  /** Steht an der Zeile, damit sie mit der geladenen Datei verfällt; gilt nur, solange der Schlüssel passt */
  _entscheidung: { schluessel: string; wahl: TelefonartEntscheidung } | null
}
