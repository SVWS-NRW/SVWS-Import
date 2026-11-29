/** Lehrämter mit Lehrbefähigungen und Fachrichtungen sowie Unterrichtsfächer der Lehrkräfte */
import type { PersonImportZeile } from '@/models/PersonImport'

export type QualifikationArt = 'lehramt' | 'lehrbefaehigung' | 'fachrichtung'

export const QUALIFIKATION_ARTEN: Record<QualifikationArt, string> = {
  lehramt: 'Lehramt',
  lehrbefaehigung: 'Lehrbefähigung',
  fachrichtung: 'Fachrichtung',
}

/** Ein Eintrag eines amtlichen Katalogs zu einem Schlüssel */
export interface KatalogSchluessel {
  /** ID, die beim Anlegen gesendet wird */
  id: number
  /** Alle IDs des Schlüssels über die Fassungen des Katalogs; vorhandene Einträge können eine ältere tragen */
  alleIds: number[]
}

/** Eine Zeile entspricht einem Lehramt oder einer Lehrbefähigung bzw. Fachrichtung zu einem Lehramt */
export interface LehramtImportRow extends PersonImportZeile {
  /** Schlüssel des Lehramts */
  lehramt: string
  /** Lehramt, Lehrbefähigung oder Fachrichtung */
  art: string
  /** Schlüssel der Lehrbefähigung bzw. Fachrichtung; bei Art Lehramt leer */
  schluessel: string
  /** Schlüssel des Anerkennungsgrunds zur Art der Zeile (optional) */
  anerkennung: string
  _auftrag: LehramtAuftrag | null
}

export interface LehramtAuftrag {
  art: QualifikationArt
  lehramt: KatalogSchluessel
  /** Lehrbefähigung bzw. Fachrichtung, fehlt bei Art Lehramt */
  eintrag?: KatalogSchluessel
  idAnerkennungsgrund?: number
}

/** Ausschnitt aus GET /lehrer/{id}/personaldaten → lehraemter */
export interface LehrerLehramtEintrag {
  id: number
  idKatalogLehramt: number
  idAnerkennungsgrund: number | null
  lehrbefaehigungen: { id: number; idLehrbefaehigung: number; idAnerkennungsgrund: number | null }[]
  fachrichtungen: { id: number; idFachrichtung: number; idAnerkennungsgrund: number | null }[]
}

export interface UnterrichtsfachImportRow extends PersonImportZeile {
  /** Kürzel oder Bezeichnung eines Fachs der Schule */
  fach: string
  /** ID des Fachs (optional) — hat Vorrang vor Kürzel und Bezeichnung */
  idFach: string
  sek1: string
  sek2: string
  bemerkung: string
  gueltigVon: string
  gueltigBis: string
  _idFach: number | null
}
