import type { JahrgangAsdKataloge } from '@/models/Jahrgaenge'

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
  /** context: Kataloge für Prüfungen, die vom Server abhängen */
  validate?: (value: string, context?: ImportContext) => string | null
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
  /** Statistik-kuerzel (uppercase, über idReligion aus allinone.json) → ReligionKatalogEintrag; ohne Kürzel: "#<id>" */
  religionen?: Map<string, ReligionKatalogEintrag>
  /** text / kuerzel / iso3 (lowercase) → numerische Katalog-ID */
  verkehrssprachenById?: Map<string, number>
  /** kuerzel.toLowerCase() → id */
  klassen?: Map<string, number>
  /** kuerzel.toLowerCase() → id */
  jahrgaenge?: Map<string, number>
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
  /** Abgeleitete Werte, die nach der Zuordnung eingetragen und in „Prüfen“ angezeigt werden */
  ergaenzeZeile?: (row: MappedRow, context: ImportContext) => Record<string, string>
  /** Modul noch nicht implementiert — im Wizard sichtbar, aber nicht wählbar */
  comingSoon?: boolean
}
