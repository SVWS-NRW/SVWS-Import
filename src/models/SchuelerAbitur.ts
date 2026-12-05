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
  /** Abiturnote, z. B. „2.3“ */
  note: string
  zugelassen: string
  bestanden: string
  zurueckgetreten: string
  /** Statistikkürzel der zugeordneten Fächer, nur Anzeige */
  _statistik: string
  /** Abschnitt des letzten Lernabschnitts, dem die Abiturdaten zugeordnet werden; nur Anzeige */
  _abschnitt: string
}

export const ABITUR_FACH_FELDER = ['ab1', 'ab2', 'ab3', 'ab4', 'ab5'] as const

export interface AbiturKataloge {
  /** Kürzel (lowercase) → Fächer der Schule */
  faecherNachKuerzel: Map<string, FachDetails[]>
  /** Statistikkürzel (lowercase) → Fächer der Schule */
  faecherNachStatistik: Map<string, FachDetails[]>
}

/**
 * Abschnitt der Abiturdaten = Abschnitt des letzten Lernabschnitts des Schülers (Q2.2 bzw. letztes Semester).
 * null = der Schüler hat keinen Lernabschnitt, undefined = Lernabschnitte nicht geladen
 */
export type AbiturAbschnitt = { id: number; label: string } | null | undefined
