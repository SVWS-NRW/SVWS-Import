/**
 * Abfrage- und Zustimmungsstatus eines Schülers zu einem Katalogeintrag – gemeinsam für
 * Einwilligungen (Einwilligungsart) und Lernplattformen. Eine Zeile entspricht einem Schüler und
 * einem Katalogeintrag. Alle Werte bleiben Text, damit sie in der Tabelle korrigiert werden können.
 */
export interface SchuelerZustimmungImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  /** Felder mit Fehlern, für die rote Markierung in der Tabelle */
  _fehlerFelder: string[]
  _sent: boolean
  _schuelerId: number | null
  /** mismatch: Schüler-ID gefunden, aber Name/Geburtsdatum passen nicht dazu */
  _lookupStatus: 'pending' | 'ok' | 'not_found' | 'ambiguous' | 'mismatch'
  /** ID der Einwilligungsart bzw. Lernplattform, null wenn unbekannt */
  _idEintrag: number | null
  // Identifikation des Schülers — Schüler-ID hat Vorrang vor Name + Geburtsdatum
  schuelerId: string
  nachname: string
  vorname: string
  geburtsdatum: string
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
