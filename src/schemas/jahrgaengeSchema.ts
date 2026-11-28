import type { ImportModule, MappedRow, ImportContext, FieldDefinition } from '@/models/ImportSchema'
import { jahrgangImportToApi, type JahrgangImportRow, type JahrgangCreateRequest } from '@/models/Jahrgaenge'
import { parseJaNein, parseGanzzahl } from '@/models/SchuelerLernabschnitt'

/** „5“ → „05“, wie die ASD-Kürzel geschrieben werden */
const asdKuerzel = (v: string) => {
  const s = v.trim().toUpperCase()
  return /^\d$/.test(s) ? `0${s}` : s
}

const text = (max: number) => (v: string): string | null =>
  v.trim().length > max ? `Höchstens ${max} Zeichen` : null

const ganzzahl = (v: string): string | null =>
  !v.trim() || parseGanzzahl(v) !== null ? null : 'Ganze Zahl ab 0 erwartet'

const feld = (key: string, label: string, category: string, aliases: string[], extra: Partial<FieldDefinition> = {}): FieldDefinition =>
  ({ key, label, category, required: false, type: 'string', aliases, ...extra })

const zahl = (key: string, label: string, category: string, aliases: string[]) =>
  feld(key, label, category, aliases, { type: 'number', validate: ganzzahl })

const fields: FieldDefinition[] = [
  // Die ersten beiden Pflichtfelder bezeichnen die Zeile in Fehlermeldungen
  feld('kuerzel', 'Kürzel', 'Pflichtangaben', ['kuerzel', 'kürzel', 'internkrz', 'jahrgangskürzel', 'jahrgang'],
    { required: true, validate: text(20) }),
  feld('kuerzelStatistik', 'Statistik-Kürzel', 'Pflichtangaben', ['kuerzelstatistik', 'statistikkrz', 'statistikkürzel', 'asdjahrgang'], {
    required: true,
    validate: (v, context) => {
      const katalog = context?.kataloge?.jahrgangAsd
      return !katalog || katalog.jahrgaenge.has(asdKuerzel(v)) ? null : 'Kein gültiger ASD-Jahrgang'
    },
  }),

  // Kein Pflichtfeld bei der Zuordnung: Schild-Exporte haben keine Bezeichnung
  feld('bezeichnung', 'Bezeichnung', 'Jahrgang', ['bezeichnung'],
    { validate: text(100), hint: 'Leer = Bezeichnung des ASD-Jahrgangs' }),
  feld('kurzbezeichnung', 'Kurzbezeichnung', 'Jahrgang', ['kurzbezeichnung'], { validate: text(2) }),
  feld('kuerzelSchulgliederung', 'Schulgliederung', 'Jahrgang', ['kuerzelschulgliederung', 'schulgliederung', 'gliederung'], {
    validate: (v, context) => {
      const katalog = context?.kataloge?.jahrgangAsd
      return !katalog || !v.trim() || katalog.schulgliederungen.has(v.trim()) ? null : 'Schulgliederung unbekannt'
    },
  }),
  zahl('sortierung', 'Sortierung', 'Jahrgang', ['sortierung']),
  feld('istSichtbar', 'Sichtbar', 'Jahrgang', ['istsichtbar', 'sichtbar'], {
    type: 'boolean',
    validate: v => !v.trim() || parseJaNein(v) !== null ? null : 'J/N, ja/nein oder true/false erwartet',
  }),

  feld('anzahlRestabschnitte', 'Restabschnitte', 'Weitere Angaben', ['anzahlrestabschnitte', 'restabschnitte'], {
    type: 'number',
    validate: v => !v.trim() || (parseGanzzahl(v) !== null && Number(v) <= 41) ? null : 'Zahl von 0 bis 41 erwartet',
  }),
  zahl('idBildungsstufe', 'ID Bildungsstufe', 'Weitere Angaben', ['idbildungsstufe']),
  zahl('idFolgejahrgang', 'ID Folgejahrgang', 'Weitere Angaben', ['idfolgejahrgang']),
  zahl('gueltigVon', 'Gültig von (ID Abschnitt)', 'Weitere Angaben', ['gueltigvon']),
  zahl('gueltigBis', 'Gültig bis (ID Abschnitt)', 'Weitere Angaben', ['gueltigbis']),
]

const wert = (row: MappedRow, key: string) => String(row[key] ?? '').trim()

function katalogBezeichnung(row: MappedRow, context: ImportContext): string {
  return context.kataloge?.jahrgangAsd?.jahrgangTextByKuerzel.get(asdKuerzel(wert(row, 'kuerzelStatistik'))) ?? ''
}

export const jahrgaengeSchema: ImportModule = {
  id: 'jahrgaenge',
  entityType: 'jahrgaenge',
  moduleType: 'stammdaten',
  label: 'Jahrgänge',
  description: 'Jahrgangsstufen anlegen: Kürzel, Bezeichnung, ASD-Jahrgang, Sortierung',
  icon: 'pi pi-calendar',
  fields,

  /** Fehlt die Bezeichnung, wird die des ASD-Jahrgangs eingetragen – sichtbar und änderbar in „Prüfen“ */
  ergaenzeZeile(row: MappedRow, context: ImportContext): Record<string, string> {
    const bezeichnung = wert(row, 'bezeichnung') ? '' : katalogBezeichnung(row, context)
    return bezeichnung ? { bezeichnung } : {}
  },

  toApiPayload(row: MappedRow, context: ImportContext): JahrgangCreateRequest {
    const kataloge = context.kataloge?.jahrgangAsd
    if (!kataloge) throw new Error('Die Jahrgangs-Kataloge konnten nicht geladen werden. Bitte die Datei erneut laden.')
    const bezeichnung = wert(row, 'bezeichnung') || katalogBezeichnung(row, context)
    if (!bezeichnung) throw new Error('Bezeichnung fehlt')
    const sichtbar = parseJaNein(wert(row, 'istSichtbar'))
    // Dieselbe Aufbereitung wie beim Direktimport
    const zeile = Object.fromEntries(fields.map(f => [f.key, wert(row, f.key)])) as unknown as JahrgangImportRow
    return jahrgangImportToApi({
      ...zeile,
      bezeichnung,
      kuerzelStatistik: asdKuerzel(wert(row, 'kuerzelStatistik')),
      istSichtbar: sichtbar === null ? '' : String(sichtbar),
    }, kataloge)
  },
}
