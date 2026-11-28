import type { SchuelerImportZeile } from '@/models/SchuelerImportZeile'

/** Maximale Längen im SVWS-Server (Ausbilder wie im SVWS-Webclient) */
export const BETRIEB_MAX_LAENGEN = { name: 50, strasse: 55, hausnummer: 10, telefon: 20 } as const
export const AUSBILDER_MAX_LAENGE = 30

/**
 * Entscheidung zu einem Betrieb, der nicht eindeutig im Katalog steht; ohne Entscheidung wird nicht importiert.
 * „wie“: derselbe Betrieb wie ein anderer, neu anzulegender aus der Datei (andere Schreibweise).
 * „angelegt“ entsteht nur beim Senden, nachdem der Betrieb angelegt wurde.
 */
export type BetriebEntscheidung =
  | { typ: 'zuordnen'; id: number }
  | { typ: 'anlegen' }
  | { typ: 'wie'; schluessel: string }
  | { typ: 'angelegt'; id: number }

/** Angaben zum Betrieb aus der Datei: zum Vergleichen und zum Anlegen */
export interface BetriebAngaben {
  name: string
  strasse: string
  hausnummer: string
  plz: string
  ort: string
  telefon: string
}

/** Ein in der Datei vorkommender Betrieb, über den entschieden werden muss */
export interface NeuerBetrieb {
  schluessel: string
  anzahl: number
  /** Je Feld die erste Angabe aus den Zeilen */
  angaben: BetriebAngaben
  /** Gleichnamiger Betrieb im Katalog mit anderer PLZ; dann ist Anlegen nicht möglich */
  idGleicherName: number | null
  /** Felder, zu denen die Zeilen unterschiedliche Angaben enthalten */
  abweichungen: string[]
}

/** Eine Zeile entspricht einem Betrieb beim Schüler (Ausbildung oder Praktikum). */
export interface SchuelerBetriebImportRow extends SchuelerImportZeile {
  /** ID des Betriebs laut Datei (optional) — hat Vorrang vor dem Namen */
  betriebId: string
  betrieb: string
  strasse: string
  hausnummer: string
  plz: string
  ort: string
  telefon: string
  ansprechpartner: string
  /** Kürzel der betreuenden Lehrkraft */
  betreuungslehrer: string
  beschaeftigungsart: string
  nameAusbilder: string
  vertragsbeginn: string
  vertragsende: string
  istPraktikum: string
  erhaeltAnschreiben: string
  /** Schlüssel des Betriebs, wenn über ihn entschieden werden muss */
  _neuerBetrieb: string | null
  /** Steht an der Zeile, damit sie mit der geladenen Datei verfällt; gilt nur, solange der Schlüssel passt */
  _entscheidung: { schluessel: string; wahl: BetriebEntscheidung } | null
}
