/** Gemeinsame Angaben der Importzeilen, die Einträge zu vorhandenen Schülern anlegen oder überschreiben */
export interface SchuelerImportZeile {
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
}

/** Werte, die an den SVWS-Server gesendet werden; leere Zellen fehlen */
export type ImportDaten = Record<string, string | number | boolean>
