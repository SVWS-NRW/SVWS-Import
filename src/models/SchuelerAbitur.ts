import type { SchuelerImportZeile } from '@/models/SchuelerImportZeile'
import type { FachDetails } from '@/models/Faecher'

/**
 * Eine Zeile entspricht den Abiturdaten eines Schülers für die Statistik: Prüfungsfächer, Note und Status.
 * Quelle ist eine CSV mit einer Zeile je Schüler oder die Delphi-Dateien SchuelerAbitur.dat und
 * SchuelerAbiFaecher.dat, die beim Einlesen zu einer Zeile je Schüler zusammengeführt werden.
 */
export interface AbiturImportRow extends SchuelerImportZeile {
  /** Kürzel der Prüfungsfächer im Fächerkatalog der Schule; ab1 und ab2 sind die Leistungskurse */
  ab1: string
  ab2: string
  ab3: string
  ab4: string
  ab5: string
  /** nur Waldorfschulen: die Abiturprüfung umfasst dort acht Fächer */
  ab6: string
  ab7: string
  ab8: string
  /** Abiturnote, z. B. „2.3“ */
  note: string
  zugelassen: string
  bestanden: string
  zurueckgetreten: string
  /** Statistikkürzel der zugeordneten Fächer, nur Anzeige */
  _statistik: string
  /** Anzahl der Fächer, zu denen die Datei weitere Angaben enthält; nur Anzeige */
  _umfang: string
  /** Weitere Angaben der Datei; sie sind in der Tabelle nicht bearbeitbar */
  _details?: AbiturDetails
  /** Abschnitt, dem die Abiturdaten zugeordnet werden; nur Anzeige */
  _abschnitt: string
  /** true = der Abschnitt der vorhandenen Abiturdaten bleibt, obwohl er nicht der letzte passende ist */
  _abschnittAbweichung: boolean
}

export const ABITUR_FACH_FELDER = ['ab1', 'ab2', 'ab3', 'ab4', 'ab5', 'ab6', 'ab7', 'ab8'] as const

export interface SchuelerAbiturFachHalbjahr {
  /** EF.1 bis Q2.2 */
  halbjahr: string
  /** M: mündlich, S: schriftlich */
  belegungsart: string
  notenpunkte: string | null
  wochenstunden: number | null
  markierung: string | null
}

/** Fach in GET/PUT /abitur/schueler/{id} */
export interface SchuelerAbiturFach {
  idFach: number
  abiturFach: number | null
  kursart: string | null
  idKurs?: number | null
  idFachlehrer?: number | null
  facharbeitNotenpunkte?: number | null
  facharbeitFuerBerechnung?: boolean | null
  block1PunktSumme?: number | null
  block1NotenpunkteDurchschnitt?: number | null
  block2Notenpunkte?: number | null
  block2PunkteZwischenstand?: number | null
  block2MuendlichePruefungAbweichung?: boolean | null
  block2MuendlichePruefungBestehen?: boolean | null
  block2MuendlichePruefungFreiwillig?: boolean | null
  block2MuendlichePruefungReihenfolge?: number | null
  block2MuendlichePruefungNotenpunkte?: number | null
  block2Punkte?: number | null
  halbjahre: SchuelerAbiturFachHalbjahr[]
}

/** Body von GET/PUT /abitur/schueler/{id}. Der Server lehnt unbekannte Attribute ab. */
export interface SchuelerAbitur {
  idSchueler: number
  idSchuljahresabschnitt: number | null
  fehlstundenSumme?: number | null
  fehlstundenSummeUnentschuldigt?: number | null
  facharbeitFach?: string | null
  facharbeitNotenpunkte?: number | null
  projektkursThema?: string | null
  fremdspracheSekIManuellGeprueft?: boolean | null
  block1AnzahlKurse?: number | null
  block1DefiziteGesamt?: number | null
  block1DefiziteLK?: number | null
  block1Defizite0Punkte?: number | null
  block1PunktSummeNormiert?: number | null
  block1NotenpunkteDurchschnitt?: number | null
  block1PunktSummeGK?: number | null
  block1PunktSummeLK?: number | null
  /** +: zugelassen, -: nicht zugelassen, R: zurückgetreten */
  block1Zulassung?: string | null
  besondereLernleistungArt?: string | null
  besondereLernleistungNotenpunkte?: number | null
  besondereLernleistungThema?: string | null
  block2PunktSumme?: number | null
  block2DefiziteGesamt?: number | null
  block2DefiziteLK?: number | null
  hatBestanden?: boolean | null
  /** Mit Komma, z. B. „2,3“ */
  note?: string | null
  gesamtPunkte?: number | null
  verbesserungAbPunktzahl?: number | null
  verbesserungBenoetigtePunkte?: number | null
  faecher: SchuelerAbiturFach[]
}

/** Angaben einer Datei: nur die ausgefüllten Werte */
export type AbiturKopfWerte = Partial<Omit<SchuelerAbitur, 'idSchueler' | 'idSchuljahresabschnitt' | 'faecher'>>
export type AbiturFachWerte = Partial<Omit<SchuelerAbiturFach, 'idFach' | 'abiturFach'>>

export interface AbiturDetails {
  werte: AbiturKopfWerte
  /** lehrer: Kürzel der Lehrkraft des Faches, nur in der CSV */
  faecher: { fach: string; lehrer?: string; werte: AbiturFachWerte }[]
  /** true = die Datei nennt alle Fächer des Schülers (SchuelerAbiFaecher.dat) */
  alleFaecher: boolean
  /** Unverständliche Angaben in den Dateien */
  fehler: string[]
}

/** Geprüfte Angaben einer Importzeile */
export interface AbiturImport {
  idSchuljahresabschnitt: number | null
  werte: AbiturKopfWerte
  faecher: { idFach: number; abiturFach: number | null; werte: AbiturFachWerte }[]
  /** true = die Datei nennt alle Fächer des Schülers; andere vorhandene Fächer entfallen beim Überschreiben */
  alleFaecher: boolean
}

export interface AbiturKataloge {
  /** Kürzel (lowercase) → Fächer der Schule */
  faecherNachKuerzel: Map<string, FachDetails[]>
  /** Statistikkürzel (lowercase) → Fächer der Schule */
  faecherNachStatistik: Map<string, FachDetails[]>
  waldorf: boolean
  /** Kürzel (lowercase) → Lehrer-ID */
  lehrerNachKuerzel: Map<string, number>
}

/**
 * Abschnitt der Abiturdaten: der Abschnitt der vorhandenen Abiturdaten, sonst der letzte Lernabschnitt des
 * Schülers in einem 2. Halbjahr (am WB der letzte). abweichendVon = dieser letzte, wenn der vorhandene ein
 * anderer ist. null = der Schüler hat keinen passenden Abschnitt, undefined = nicht geladen
 */
export type AbiturAbschnitt = { id: number; label: string; abweichendVon?: string } | null | undefined
