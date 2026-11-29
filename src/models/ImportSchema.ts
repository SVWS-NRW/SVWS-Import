import type { JahrgangAsdKataloge, JahrgangDetails } from '@/models/Jahrgaenge'
import type { HistorisierterKatalog } from '@/services/katalogService'

export type FieldType = 'string' | 'date' | 'number' | 'enum' | 'boolean'

export type EntityType = 'schueler' | 'lehrer' | 'klassen' | 'kurse' | 'jahrgaenge' | 'faecher' | 'betriebe'

export type ModuleType =
  | 'stammdaten'
  | 'erzieherdaten'
  | 'lernabschnitt'
  | 'leistungen'
  | 'zusatzdaten'
  | 'sonstiges'

export interface EnumOption {
  value: string
  label: string
  aliases: string[]
}

export interface FieldDefinition {
  key: string
  label: string
  category: string
  required: boolean
  type: FieldType
  aliases: string[]
  enumOptions?: EnumOption[]
  hint?: string
  /** context: Kataloge für Prüfungen, die vom Server abhängen; row: für Prüfungen über mehrere Felder */
  validate?: (value: string, context?: ImportContext, row?: Partial<MappedRow>) => string | null
}

export interface OrtKatalogEintrag {
  id: number
  plz: string | null
  ortsname: string | null
}

export interface ReligionKatalogEintrag {
  id: number
  bezeichnung: string | null
  kuerzel: string | null
}


export interface ImportKataloge {
  /** diverse Schlüssel (schluessel, codeDEStatis, iso3, kuerzel, text, bezeichnung, staatsangehoerigkeit) → numerische Katalog-ID */
  nationalitaetenById?: Map<string, number>
  /** "PLZ|ortsname" (lowercase) → OrtKatalogEintrag */
  orte?: Map<string, OrtKatalogEintrag>
  /** `${ortId}|${ortsteil lowercase}` → ID */
  ortsteile?: Map<string, number>
  schulgliederungen?: HistorisierterKatalog
  /** Schuljahr des Zielabschnitts beim Schülerimport */
  schuljahr?: number
  /** Anzeigename des Zielabschnitts für Fehlermeldungen beim Schülerimport */
  abschnittBezeichnung?: string
  /** Statistik-kuerzel (uppercase, über idReligion aus allinone.json) → ReligionKatalogEintrag; ohne Kürzel: "#<id>" */
  religionen?: Map<string, ReligionKatalogEintrag>
  /** text / kuerzel / iso3 (lowercase) → numerische Katalog-ID */
  verkehrssprachenById?: Map<string, number>
  /** kuerzel.toLowerCase() → id */
  klassen?: Map<string, number>
  /** ID der Klasse → ID ihres Jahrgangs (Schülerimport) */
  jahrgangJeKlasse?: Map<number, number>
  /** kuerzel.toLowerCase() → id */
  jahrgaenge?: Map<string, number>
  /** Daten der Schule zum Anlegen von Klassen */
  klassenSchule?: { jahrgaenge: JahrgangDetails[]; lehrkraefte: { id: number; kuerzel: string }[] }
  /** ASD-Kataloge zum Anlegen von Jahrgängen */
  jahrgangAsd?: JahrgangAsdKataloge
}

export interface ImportContext {
  idSchuljahresabschnitt?: number
  kataloge?: ImportKataloge
}

// MappedRow: meta-Felder mit festen Typen + dynamische Datenfelder als unknown
export interface MappedRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  _serverError?: string
  [fieldKey: string]: unknown
}

export interface ImportModule {
  id: string
  entityType: EntityType
  moduleType: ModuleType
  label: string
  description: string
  icon: string
  fields: FieldDefinition[]
  /** IDs von Modulen, die vor diesem importiert sein müssen (z.B. Stammdaten vor Lernabschnitt) */
  requiredModules?: string[]
  toApiPayload?: (row: MappedRow, context: ImportContext) => unknown
  /** Eigener Versand statt toApiPayload, wenn ein einzelner POST nicht genügt. Eine ID bei Misserfolg heißt: angelegt, Folgeschritt fehlgeschlagen */
  sende?: (row: MappedRow, context: ImportContext) => Promise<{ success: boolean; id?: number; error?: string }>
  /** Beim Hochladen zusätzlich benötigte Daten; schlägt das Laden fehl, bleibt der Wizard in Schritt 1 */
  ladeKataloge?: () => Promise<Partial<ImportKataloge>>
  /** Der Zielabschnitt muss vor dem Senden gewählt werden */
  brauchtAbschnitt?: boolean
  /** Abgeleitete Werte, die nach der Zuordnung eingetragen und in „Prüfen“ angezeigt werden */
  ergaenzeZeile?: (row: MappedRow, context: ImportContext) => Record<string, string>
  /** Modul noch nicht implementiert — im Wizard sichtbar, aber nicht wählbar */
  comingSoon?: boolean
}
