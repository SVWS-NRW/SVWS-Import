/**
 * Sprachen eines Schülers. Der SVWS-Server trennt die Sprachenfolge (Belegungen regulärer Sprachen,
 * je Schüler und Sprache genau ein Eintrag) von den Sprachprüfungen (herkunftssprachlicher Unterricht
 * und Feststellungsprüfungen). Alle Werte bleiben Text, damit sie in der Tabelle korrigiert werden können.
 */
export interface SprachZeileBasis {
  _id: string
  _valid: boolean
  _errors: string[]
  /** Felder mit Fehlern, für die rote Markierung in der Tabelle */
  _fehlerFelder: string[]
  _sent: boolean
  _result?: 'angelegt' | 'ueberschrieben' | 'uebersprungen'
  _schuelerId: number | null
  /** mismatch: Schüler-ID gefunden, aber Name/Geburtsdatum passen nicht dazu */
  _lookupStatus: 'pending' | 'ok' | 'not_found' | 'ambiguous' | 'mismatch'
  // Identifikation des Schülers — Schüler-ID hat Vorrang vor Name + Geburtsdatum
  schuelerId: string
  nachname: string
  vorname: string
  geburtsdatum: string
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

export type SprachPatch = Record<string, string | number | boolean>
