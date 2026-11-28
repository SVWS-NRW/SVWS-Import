/** Schuljahresabschnittsbezogene Daten der Lehrkräfte */
import type { PersonImportZeile } from '@/models/PersonImport'

/** Angaben, die den Schuljahresabschnitt einer Zeile bestimmen */
export interface LehrerAbschnittBezug extends PersonImportZeile {
  schuljahr: string
  abschnitt: string
  /** ID des Schuljahresabschnitts im SVWS-Server, null wenn dort unbekannt */
  _idSchuljahresabschnitt: number | null
}

/** Eine Zeile entspricht den Grunddaten einer Lehrkraft in einem Schuljahresabschnitt */
export interface AbschnittsdatenImportRow extends LehrerAbschnittBezug {
  pflichtstundensoll: string
  rechtsverhaeltnis: string
  beschaeftigungsart: string
  einsatzstatus: string
  stammschulnummer: string
  /** Aufgelöste Katalog-IDs der Zeile */
  _ids: { idRechtsverhaeltnis?: number; idBeschaeftigungsart?: number; idEinsatzstatus?: number }
}

export const STUNDENARTEN = [
  { art: 'anrechnung',     label: 'Anrechnung' },
  { art: 'mehrleistung',   label: 'Mehrleistung' },
  { art: 'minderleistung', label: 'Minderleistung' },
] as const

export type Stundenart = typeof STUNDENARTEN[number]['art']
export type EintragArt = Stundenart | 'funktion'

/** Eine Zeile entspricht einer Anrechnung, Mehr- oder Minderleistung oder Funktion in einem Schuljahresabschnitt */
export interface LehrerEintragImportRow extends LehrerAbschnittBezug {
  /** Anrechnung, Mehrleistung, Minderleistung oder Funktion */
  art: string
  /** Schlüssel des Stundengrunds bzw. Bezeichnung der schulinternen Funktion */
  grund: string
  /** ID der schulinternen Funktion (optional) — hat Vorrang vor der Bezeichnung */
  idFunktion: string
  /** Stunden; bei Funktionen leer */
  anzahl: string
  _art: EintragArt | null
  /** ID des Stundengrunds bzw. der Funktion */
  _idGrund: number | null
}

/** Ausschnitt aus GET /lehrer/{id}/personaldaten → abschnittsdaten */
export interface LehrerAbschnittsdaten {
  id: number
  idSchuljahresabschnitt: number
  anrechnungen: LehrerStundenEintrag[]
  mehrleistung: LehrerStundenEintrag[]
  minderleistung: LehrerStundenEintrag[]
  funktionen: { id: number; idFunktion: number }[]
}

export interface LehrerStundenEintrag {
  id: number
  idGrund: number | null
  anzahl: number
}
