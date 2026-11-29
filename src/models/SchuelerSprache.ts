import type { SchuelerImportZeile, ImportDaten } from '@/models/SchuelerImportZeile'

/**
 * Sprachen eines Schülers. Der SVWS-Server trennt die Sprachenfolge (Belegungen regulärer Sprachen,
 * je Schüler und Sprache genau ein Eintrag) von den Sprachprüfungen (herkunftssprachlicher Unterricht
 * und Feststellungsprüfungen). Alle Werte bleiben Text, damit sie in der Tabelle korrigiert werden können.
 */
export interface SprachZeileBasis extends SchuelerImportZeile {
  /** Sprachkürzel oder Sprachname */
  sprache: string
  referenzniveau: string
}

export interface SprachbelegungImportRow extends SprachZeileBasis {
  reihenfolge: string
  jahrgangVon: string
  abschnittVon: string
  jahrgangBis: string
  abschnittBis: string
  kleinesLatinum: string
  latinum: string
  graecum: string
  hebraicum: string
  /** Nur Weiterbildungskolleg: zweite Fremdsprache durch Nachweis */
  nachweis: string
}

export interface SprachpruefungImportRow extends SprachZeileBasis {
  /** HSU oder FSP (Feststellungsprüfung) */
  pruefungsart: string
  jahrgang: string
  pruefungsdatum: string
  /** Kürzel oder ID des Sprachprüfungsniveaus */
  anspruchsniveau: string
  note: string
  zeugnisbezeichnung: string
  ersetztErste: string
  ersetztZweite: string
  ersetztWahlpflicht: string
  fortgefuehrt: string
}

/** Eintrag des Sprachkatalogs (ASD-Fächerkatalog, Fremdsprachen mit atomarem Kürzel) */
export interface SprachEintrag {
  kuerzel: string
  name: string
  /** regulaer: Sprachenfolge; herkunft: Sprachprüfungen; ausserhalb: außerhalb des Fachunterrichts */
  art: 'regulaer' | 'herkunft' | 'ausserhalb'
}

export interface SprachKataloge {
  /** Kürzel (Großschreibung) → Eintrag */
  sprachen: Map<string, SprachEintrag>
  /** Gültige Jahrgangs-Kürzel (Großschreibung) */
  jahrgaenge: Set<string>
  /** Schlüssel oder Kürzel (Großschreibung) → Schlüssel */
  referenzniveaus: Map<string, string>
  /** Kürzel (Großschreibung) oder ID → ID */
  pruefungsniveaus: Map<string, number>
}

export type SprachPatch = ImportDaten
