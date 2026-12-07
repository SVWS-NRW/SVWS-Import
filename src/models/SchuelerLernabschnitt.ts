import { parseJaNein } from '@/utils/jaNein'

export { parseJaNein }

/**
 * Lernabschnittsdaten zu Schülern. Eine Zeile entspricht dem Lernabschnitt eines Schülers in einem
 * Schuljahresabschnitt (bei Klassenwechsel ggf. mehrere, unterschieden über die WechselNr).
 * Alle Werte bleiben Text, damit sie in der Tabelle korrigiert werden können; aufgelöst wird erst im Store.
 */
export interface SchuelerLernabschnittImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  /** Felder mit Fehlern, für die rote Markierung in der Tabelle */
  _fehlerFelder: string[]
  _sent: boolean
  _schuelerId: number | null
  /** mismatch: Schüler-ID gefunden, aber Name/Geburtsdatum passen nicht dazu */
  _lookupStatus: 'pending' | 'ok' | 'not_found' | 'ambiguous' | 'mismatch'
  /** ID des Schuljahresabschnitts im SVWS-Server, null wenn dort unbekannt */
  _idSchuljahresabschnitt: number | null
  _result?: 'angelegt' | 'ueberschrieben' | 'uebersprungen'
  // Identifikation des Schülers — Schüler-ID hat Vorrang vor Name + Geburtsdatum
  schuelerId: string
  nachname: string
  vorname: string
  geburtsdatum: string
  // Abschnitt
  schuljahr: string
  abschnitt: string
  /** 0 = aktueller Lernabschnitt, 1 = vor dem ersten Wechsel … (leer = 0) */
  wechselNr: string
  // Zuordnung
  jahrgang: string
  klasse: string
  /** Lehrer-Kürzel; im Schild-Export „Klassenlehrer“ */
  tutor: string
  schulgliederung: string
  organisationsform: string
  klassenart: string
  /** Besuchsjahre in der Schuleingangsphase (1–3); änderbar nur in den Jahrgängen 1 und 2 */
  epJahre: string
  // Förderung
  foerderschwerpunkt1: string
  foerderschwerpunkt2: string
  schwerbehinderung: string
  // Bewertung
  gewertet: string
  wiederholung: string
  versetzung: string
  abschlussart: string
  datumKonferenz: string
  datumZeugnis: string
  zeugnisart: string
  // Fehlstunden
  fehlstundenGesamt: string
  fehlstundenUnentschuldigt: string
  fehlstundenGrenzwert: string
  // Zeitraum
  datumAnfang: string
  datumEnde: string
  /** Nur Anzeige: der SVWS-Server übernimmt Abschlüsse derzeit nicht per PATCH */
  abschlussAllgemein: string
  abschlussBerufsbildend: string
}

/** Über Kataloge aufgelöste IDs einer Zeile; undefined = Feld leer, wird nicht gesendet */
export interface LernabschnittIds {
  jahrgangID?: number
  klassenID?: number
  tutorID?: number
  idSchulgliederung?: number
  idOrganisationsform?: number
  idKlassenart?: number
  idEpJahre?: number
  foerderschwerpunkt1ID?: number
  foerderschwerpunkt2ID?: number
  idVersetzungsvermerk?: number
}

/**
 * Kürzel → ID aus dem Core-Type „Versetzungsvermerk“ des SVWS-Servers (Versetzungsvermerk.json).
 * Die allinone.json enthält diesen Katalog nicht. Welche Vermerke zur Schulform passen, prüft der Server.
 */
export const VERSETZUNGSVERMERKE: ReadonlyMap<string, number> = new Map([
  ['V', 10], ['VN', 20], ['VV', 30], ['FR', 40], ['N', 50],
  ['NP', 60], ['A', 70], ['BE', 80], ['BS', 90], ['VP', 100],
])

/** Ganze Zahl ≥ 0, sonst null */
export function parseGanzzahl(raw: string): number | null {
  const v = raw.trim()
  return /^\d+$/.test(v) ? Number(v) : null
}

/**
 * Attribute für PATCH /schueler/lernabschnittsdaten/{id} und für das Anlegen. Leere Zellen werden nicht gesendet,
 * damit vorhandene Werte erhalten bleiben bzw. beim Anlegen die Standardwerte des Servers gelten.
 */
export function lernabschnittPatch(row: SchuelerLernabschnittImportRow, ids: LernabschnittIds): Record<string, unknown> {
  const patch: Record<string, unknown> = { ...ids }
  for (const key of Object.keys(patch)) if (patch[key] === undefined) delete patch[key]

  const bool = (raw: string, attr: string) => {
    const v = parseJaNein(raw)
    if (v !== null) patch[attr] = v
  }
  const zahl = (raw: string, attr: string) => {
    const v = parseGanzzahl(raw)
    if (v !== null) patch[attr] = v
  }
  const text = (raw: string, attr: string) => {
    if (raw.trim()) patch[attr] = raw.trim()
  }

  bool(row.gewertet, 'istGewertet')
  bool(row.wiederholung, 'istWiederholung')
  bool(row.schwerbehinderung, 'hatSchwerbehinderungsNachweis')
  zahl(row.abschlussart, 'abschlussart')
  text(row.datumKonferenz, 'datumKonferenz')
  text(row.datumZeugnis, 'datumZeugnis')
  text(row.zeugnisart, 'zeugnisart')
  zahl(row.fehlstundenGesamt, 'fehlstundenGesamt')
  zahl(row.fehlstundenUnentschuldigt, 'fehlstundenUnentschuldigt')
  zahl(row.fehlstundenGrenzwert, 'fehlstundenGrenzwert')
  text(row.datumAnfang, 'datumAnfang')
  text(row.datumEnde, 'datumEnde')
  return patch
}
