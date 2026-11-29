/**
 * Importzeilen, die Angaben zu vorhandenen Personen (Schüler oder Lehrkräfte) ändern.
 * Alle Werte bleiben Text, damit sie in der Tabelle korrigiert werden können.
 */
export interface PersonImportZeile {
  _id: string
  _valid: boolean
  _errors: string[]
  /** Felder mit Fehlern, für die rote Markierung in der Tabelle */
  _fehlerFelder: string[]
  _sent: boolean
  _result?: 'angelegt' | 'ueberschrieben' | 'uebersprungen'
  /** ID der zugeordneten Person im SVWS-Server */
  _personId: number | null
  /** mismatch: ID bzw. Kürzel gefunden, aber die übrigen Angaben passen nicht dazu */
  _lookupStatus: 'pending' | 'ok' | 'not_found' | 'ambiguous' | 'mismatch'
  /** Schüler-ID bzw. Lehrer-ID laut Datei (optional) — hat Vorrang vor den übrigen Angaben */
  personId: string
  nachname: string
  vorname: string
  /** Nur Schüler */
  geburtsdatum: string
  /** Nur Lehrkräfte */
  kuerzel: string
}

export type PersonArt = 'schueler' | 'lehrer'

/**
 * Abfrage- und Zustimmungsstatus zu einem Katalogeintrag – gemeinsam für Einwilligungen
 * (Einwilligungsart) und Lernplattformen. Eine Zeile entspricht einer Person und einem Katalogeintrag.
 */
export interface ZustimmungImportRow extends PersonImportZeile {
  /** ID der Einwilligungsart bzw. Lernplattform, null wenn unbekannt */
  _idEintrag: number | null
  /** ID der Einwilligungsart bzw. Lernplattform laut Datei (optional) — hat Vorrang vor dem Namen */
  eintragId: string
  /** Name der Einwilligungsart (Bezeichnung oder Schlüssel) bzw. der Lernplattform */
  eintrag: string
  /** J/N, leer = unverändert lassen */
  abgefragt: string
  /** J/N, leer = unverändert lassen */
  zugestimmt: string
}

/** Zu übertragende Werte; undefined = Zelle leer, wird nicht gesendet */
export interface Zustimmung {
  abgefragt?: boolean
  zugestimmt?: boolean
}

/**
 * Felder von PATCH /lehrer/{id}/personaldaten. Die Namen entsprechen den Spalten des Lehrerexports,
 * maxLaenge den Grenzen des SVWS-Servers.
 */
export const PERSONALDATEN_FELDER = [
  { key: 'identNrTeil1',             label: 'Ident-Nr. (Teil 1)',      art: 'text',  maxLaenge: 10 },
  { key: 'identNrTeil2SerNr',        label: 'Ident-Nr. (Teil 2)',      art: 'text',  maxLaenge: 5 },
  { key: 'personalaktennummer',      label: 'Personalaktennummer',     art: 'text',  maxLaenge: 20 },
  { key: 'lbvPersonalnummer',        label: 'LBV-Personalnummer',      art: 'text',  maxLaenge: 15 },
  { key: 'lbvVerguetungsschluessel', label: 'LBV-Vergütungsschlüssel', art: 'text',  maxLaenge: 1 },
  { key: 'zugangsdatum',             label: 'Zugangsdatum',            art: 'datum', maxLaenge: 10 },
  { key: 'zugangsgrund',             label: 'Zugangsgrund',            art: 'grund', maxLaenge: 10 },
  { key: 'abgangsdatum',             label: 'Abgangsdatum',            art: 'datum', maxLaenge: 10 },
  { key: 'abgangsgrund',             label: 'Abgangsgrund',            art: 'grund', maxLaenge: 10 },
] as const

export type PersonaldatenFeld = typeof PERSONALDATEN_FELDER[number]['key']

export type PersonaldatenImportRow = PersonImportZeile & Record<PersonaldatenFeld, string>
