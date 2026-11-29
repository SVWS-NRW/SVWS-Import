import type { SchuelerImportZeile } from '@/models/SchuelerImportZeile'

/**
 * Eine Zeile entspricht einem KAoA-Eintrag (Kein Abschluss ohne Anschluss). Das Zusatzmerkmal legt
 * Merkmal und Kategorie fest. Seine Optionsart bestimmt, welches der vier Wertfelder gefüllt wird.
 */
export interface KAoAImportRow extends SchuelerImportZeile {
  schuljahr: string
  abschnitt: string
  /** Kürzel, z. B. „SBO 10.7.8“ */
  zusatzmerkmal: string
  anschlussoption: string
  berufsfeld: string
  ebene4: string
  bemerkung: string
  /** Aus dem Lernabschnitt abgeleitet, nur Anzeige */
  _jahrgang: string
}

/** Historien-Eintrag eines KAoA-Katalogs aus allinone.json, ergänzt um den Bezeichner des Core-Types */
export interface KAoAEintrag {
  bezeichner: string
  id: number
  kuerzel: string
  schluessel: string
  text: string
  gueltigVon: number | null
  gueltigBis: number | null
  /** Kategorie: zulässige Jahrgänge (Bezeichner) */
  jahrgaenge?: string[]
  /** Merkmal: Bezeichner der Kategorie */
  kategorie?: string
  /** Zusatzmerkmal: Bezeichner des Merkmals; Ebene 4: Bezeichner des Zusatzmerkmals */
  merkmal?: string
  zusatzmerkmal?: string
  /** Zusatzmerkmal: KEINE, ANSCHLUSSOPTION, BERUFSFELD, FREITEXT, FREITEXT_BERUF, SBO_EBENE_4 */
  optionsart?: string
  /** Anschlussoption: Bezeichner der Zusatzmerkmale, bei denen sie gewählt werden kann */
  anzeigeZusatzmerkmal?: string[]
}

export interface KAoAKataloge {
  kategorien: KAoAEintrag[]
  merkmale: KAoAEintrag[]
  zusatzmerkmale: KAoAEintrag[]
  anschlussoptionen: KAoAEintrag[]
  berufsfelder: KAoAEintrag[]
  ebene4: KAoAEintrag[]
  jahrgaenge: KAoAEintrag[]
}
