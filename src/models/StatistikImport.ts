/**
 * Statistik-Import: Eine Schule liefert aus einem Fremdprogramm alle CSV-Dateien in einem Ordner.
 * Daraus wird ein neues SVWS-Schema angelegt, mit der Schulnummer initialisiert und befüllt.
 */

/** Antwort des SVWS-Servers auf Schema-Operationen (/api/schema/root/...) */
export interface OperationResponse {
  success: boolean
  log: string[]
}

/** Benutzername und Kennwort, wie sie der Server im Body erwartet (BenutzerKennwort) */
export interface BenutzerKennwort {
  user: string
  password: string
}

/** Angaben zum neuen Schema; Kennwörter werden nach dem Vorgang verworfen */
export interface SchemaAnlage {
  schulnummer: string
  schema: string
  /** Datenbankbenutzer, mit dem der SVWS-Server auf das neue Schema zugreift */
  schemaBenutzer: string
  schemaKennwort: string
  /** Neues Kennwort für den SVWS-Benutzer „Admin“; leer lässt das Kennwort leer */
  adminKennwort: string
}

export type SchrittStatus = 'offen' | 'laeuft' | 'ok' | 'fehler' | 'uebersprungen'

export interface AnlageSchritt {
  id: 'pruefen' | 'anlegen' | 'initialisieren' | 'kennwort' | 'anmelden' | 'vorigerAbschnitt'
  titel: string
  status: SchrittStatus
  meldung?: string
}

export const ANLAGE_SCHRITTE: Pick<AnlageSchritt, 'id' | 'titel'>[] = [
  { id: 'pruefen', titel: 'Zugang prüfen und Schema-Namen auf Belegung prüfen' },
  { id: 'anlegen', titel: 'Schema in der Datenbank anlegen' },
  { id: 'initialisieren', titel: 'Schule mit der Schulnummer initialisieren' },
  { id: 'kennwort', titel: 'Kennwort für den SVWS-Benutzer „Admin“ setzen' },
  { id: 'anmelden', titel: 'Als „Admin“ am neuen Schema anmelden' },
  { id: 'vorigerAbschnitt', titel: 'Vorherigen Schuljahresabschnitt anlegen' },
]

/** Name des SVWS-Benutzers, den der Server in jedem neuen Schema ohne Kennwort anlegt */
export const SCHEMA_ADMIN = 'Admin'

/** Schema- und Benutzernamen, die der Server und MariaDB ohne Maskierung annehmen */
const NAME_MUSTER = /^[a-z][a-z0-9_]{0,63}$/

export function pruefeSchemaAnlage(a: SchemaAnlage): string[] {
  const fehler: string[] = []
  if (!/^\d{6}$/.test(a.schulnummer.trim())) fehler.push('Die Schulnummer hat sechs Ziffern.')
  if (!NAME_MUSTER.test(a.schema.trim())) {
    fehler.push('Der Schema-Name beginnt mit einem Kleinbuchstaben und enthält nur Kleinbuchstaben, Ziffern und _.')
  }
  if (!NAME_MUSTER.test(a.schemaBenutzer.trim())) {
    fehler.push('Der Datenbankbenutzer beginnt mit einem Kleinbuchstaben und enthält nur Kleinbuchstaben, Ziffern und _.')
  }
  if (a.schemaBenutzer.trim() === 'root') fehler.push('Der Datenbankbenutzer des Schemas darf nicht root sein.')
  if (a.schemaKennwort.length < 8) fehler.push('Das Kennwort des Datenbankbenutzers hat mindestens 8 Zeichen.')
  return fehler
}

/** Eine Datei, die im Ordner des Fremdprogramms erwartet wird */
export interface StatistikDatei {
  /** Pfad relativ zum gewählten Ordner, z. B. „kataloge/fachklassen.csv“ */
  pfad: string
  titel: string
  /** Bereich in SVWS-Import, der die Datei heute schon einzeln importiert */
  bereich: string
  pflicht: boolean
}

/** Erwartete Dateien in der Reihenfolge, in der sie importiert werden müssen */
export const STATISTIK_DATEIEN: StatistikDatei[] = [
  { pfad: 'schule-stammdaten.csv', titel: 'Stammdaten der Schule', bereich: 'Schule', pflicht: true },
  { pfad: 'schule-merkmale.csv', titel: 'Merkmale der Schule', bereich: 'Schule', pflicht: false },
  { pfad: 'schule-teilstandorte.csv', titel: 'Teilstandorte', bereich: 'Schule', pflicht: false },
  { pfad: 'orte.csv', titel: 'Orte', bereich: 'Orte', pflicht: false },
  { pfad: 'kataloge/konfessionen.csv', titel: 'Konfessionen', bereich: 'Weitere Kataloge', pflicht: false },
  { pfad: 'kataloge/erzieherarten.csv', titel: 'Erzieherarten', bereich: 'Weitere Kataloge', pflicht: false },
  { pfad: 'kataloge/telefonarten.csv', titel: 'Telefonarten', bereich: 'Weitere Kataloge', pflicht: false },
  { pfad: 'kataloge/entlassgruende.csv', titel: 'Entlassgründe', bereich: 'Weitere Kataloge', pflicht: false },
  { pfad: 'kataloge/fachklassen.csv', titel: 'Fachklassen', bereich: 'Weitere Kataloge', pflicht: false },
  { pfad: 'jahrgaenge.csv', titel: 'Jahrgänge', bereich: 'Jahrgänge', pflicht: true },
  { pfad: 'faecher.csv', titel: 'Fächer', bereich: 'Fächer', pflicht: true },
  { pfad: 'lehrkraefte.csv', titel: 'Lehrkräfte', bereich: 'Lehrer', pflicht: true },
  { pfad: 'lehrer-personaldaten.csv', titel: 'Personaldaten der Lehrkräfte', bereich: 'Lehrer', pflicht: false },
  { pfad: 'lehrer-abschnittsdaten.csv', titel: 'Abschnittsdaten der Lehrkräfte', bereich: 'Lehrer', pflicht: true },
  { pfad: 'lehrer-lehraemter.csv', titel: 'Lehrämter, Lehrbefähigungen, Fachrichtungen', bereich: 'Lehrer', pflicht: false },
  { pfad: 'lehrer-unterrichtsfaecher.csv', titel: 'Unterrichtsfächer der Lehrkräfte', bereich: 'Lehrer', pflicht: false },
  { pfad: 'lehrer-stunden-funktionen.csv', titel: 'Anrechnungen und Funktionen', bereich: 'Lehrer', pflicht: false },
  { pfad: 'klassen.csv', titel: 'Klassen', bereich: 'Klassen', pflicht: true },
  { pfad: 'betriebe.csv', titel: 'Betriebe', bereich: 'Betriebe', pflicht: false },
  { pfad: 'ansprechpartner.csv', titel: 'Ansprechpartner der Betriebe', bereich: 'Betriebe', pflicht: false },
  { pfad: 'schueler-stammdaten.csv', titel: 'Schülerstammdaten', bereich: 'Schüler', pflicht: true },
  { pfad: 'schueler-lernabschnitte.csv', titel: 'Lernabschnitte', bereich: 'Schüler', pflicht: true },
  { pfad: 'schueler-schulbesuch.csv', titel: 'Schulbesuch', bereich: 'Schüler', pflicht: false },
  { pfad: 'schueler-erzieher.csv', titel: 'Erziehungsberechtigte', bereich: 'Schüler', pflicht: false },
  { pfad: 'schueler-telefonnummern.csv', titel: 'Telefonnummern', bereich: 'Schüler', pflicht: false },
  { pfad: 'schueler-betriebe.csv', titel: 'Ausbildungs- und Praktikumsbetriebe', bereich: 'Schüler', pflicht: false },
  { pfad: 'unterricht-klassen.csv', titel: 'Klassenunterricht', bereich: 'Unterricht', pflicht: false },
  { pfad: 'unterricht-kurse.csv', titel: 'Kurse', bereich: 'Unterricht', pflicht: false },
  { pfad: 'unterricht-schueler.csv', titel: 'Schülerunterricht (Kurszuweisung)', bereich: 'Unterricht', pflicht: false },
  { pfad: 'teilleistungsarten.csv', titel: 'Teilleistungsarten', bereich: 'Teilleistungen', pflicht: false },
]

export interface ErkannteDatei extends StatistikDatei {
  datei: File | null
  /** Anzahl der Datenzeilen ohne Kopfzeile */
  zeilen: number | null
}

/** Pfad einer Datei relativ zum gewählten Ordner, ohne den Ordnernamen selbst */
export function relativerPfad(file: File): string {
  const voll = (file.webkitRelativePath || file.name).replace(/\\/g, '/')
  const teile = voll.split('/')
  return (teile.length > 1 ? teile.slice(1) : teile).join('/').toLowerCase()
}

/** Ordnet die Dateien eines Ordners den erwarteten Dateien zu; übrige CSV-Dateien werden gemeldet */
export function ordneDateienZu(files: File[]): { erkannt: ErkannteDatei[]; unbekannt: string[] } {
  const nachPfad = new Map(files.map(f => [relativerPfad(f), f]))
  const erkannt = STATISTIK_DATEIEN.map(d => ({ ...d, datei: nachPfad.get(d.pfad) ?? null, zeilen: null }))
  const bekannt = new Set(STATISTIK_DATEIEN.map(d => d.pfad))
  const unbekannt = [...nachPfad.keys()].filter(p => p.endsWith('.csv') && !bekannt.has(p)).sort()
  return { erkannt, unbekannt }
}

/** Zählt die nicht leeren Zeilen nach der Kopfzeile */
export async function zaehleDatenzeilen(file: File): Promise<number> {
  const zeilen = (await file.text()).split(/\r?\n/).filter(z => z.trim() !== '')
  return Math.max(0, zeilen.length - 1)
}
