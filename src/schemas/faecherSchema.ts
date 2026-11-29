import type { ImportModule, MappedRow, FieldDefinition } from '@/models/ImportSchema'
import { parseJaNein, parseGanzzahl } from '@/models/SchuelerLernabschnitt'

/** Der SVWS-Server speichert die Unterrichtssprache als ein Zeichen (BilingualeSprache; D = Deutsch) */
const UNTERRICHTSSPRACHEN: Record<string, string> = {
  d: 'D', deutsch: 'D',
  e: 'E', englisch: 'E',
  f: 'F', französisch: 'F',
  i: 'I', italienisch: 'I',
  n: 'N', niederländisch: 'N',
  s: 'S', spanisch: 'S',
  t: 'T', türkisch: 'T',
  z: 'Z', neugriechisch: 'Z',
}

const text = (max: number) => (v: string): string | null =>
  v.trim().length > max ? `Höchstens ${max} Zeichen` : null

const ganzzahl = (v: string): string | null =>
  !v.trim() || parseGanzzahl(v) !== null ? null : 'Ganze Zahl ab 0 erwartet'

const jaNein = (v: string): string | null =>
  !v.trim() || parseJaNein(v) !== null ? null : 'J/N, ja/nein oder true/false erwartet'

/** Optionale Ja/Nein-Felder; Schlüssel = Attribut des SVWS-Servers */
const JA_NEIN_FELDER: [key: string, label: string, category: string, aliases: string[]][] = [
  ['istSichtbar',                           'Sichtbar',                        'Anzeige und Zeugnis', ['istsichtbar', 'sichtbar']],
  ['aufZeugnis',                            'Auf Zeugnis',                     'Anzeige und Zeugnis', ['aufzeugnis']],
  ['holeAusAltenLernabschnitten',           'Aus alten Lernabschnitten holen', 'Anzeige und Zeugnis', ['holeausaltenlernabschnitten']],
  ['istFremdsprache',                       'Fremdsprache',                    'Fachliche Merkmale',  ['istfremdsprache', 'fremdsprache']],
  ['istOberstufenFach',                     'Oberstufenfach',                  'Fachliche Merkmale',  ['istoberstufenfach', 'oberstufenfach']],
  ['istPruefungsordnungsRelevant',          'Prüfungsordnungsrelevant',        'Fachliche Merkmale',  ['istpruefungsordnungsrelevant', 'pruefungsordnungsrelevant']],
  ['istMoeglichAlsNeueFremdspracheInSekII', 'Neue Fremdsprache in Sek II',     'Fachliche Merkmale',  ['istmoeglichalsneuefremdspracheinsekii']],
  ['istNachpruefungErlaubt',                'Nachprüfung erlaubt',             'Prüfungen',           ['istnachpruefungerlaubt', 'nachpruefungerlaubt']],
  ['istSchriftlichZK',                      'Schriftlich in der ZK',           'Prüfungen',           ['istschriftlichzk']],
  ['istSchriftlichBA',                      'Schriftlich im BA',               'Prüfungen',           ['istschriftlichba']],
  ['istFHRFach',                            'FHR-Fach',                        'Prüfungen',           ['istfhrfach', 'fhrfach']],
]

const textFeld = (key: string, label: string, category: string, aliases: string[], max: number): FieldDefinition =>
  ({ key, label, category, required: false, type: 'string', aliases, validate: text(max) })

const zahlFeld = (key: string, label: string, category: string, aliases: string[]): FieldDefinition =>
  ({ key, label, category, required: false, type: 'number', aliases, validate: ganzzahl })

const fields: FieldDefinition[] = [
  // Die ersten beiden Pflichtfelder bezeichnen die Zeile in Fehlermeldungen
  {
    key: 'kuerzel', label: 'Kürzel', category: 'Pflichtangaben', required: true, type: 'string',
    aliases: ['kuerzel', 'kürzel', 'fachkuerzel', 'fachkürzel', 'internkrz'],
    validate: text(20),
  },
  {
    key: 'bezeichnung', label: 'Bezeichnung', category: 'Pflichtangaben', required: true, type: 'string',
    aliases: ['bezeichnung', 'fachbezeichnung'],
    validate: text(255),
  },
  {
    key: 'kuerzelStatistik', label: 'Statistik-Kürzel', category: 'Pflichtangaben', required: true, type: 'string',
    aliases: ['kuerzelstatistik', 'statistikkrz', 'statistikkürzel', 'statistikschluessel'],
    validate: text(2),
    hint: 'Schlüssel aus dem ASD-Fächerkatalog; der SVWS-Server prüft ihn',
  },

  textFeld('bezeichnungZeugnis', 'Bezeichnung Zeugnis', 'Anzeige und Zeugnis', ['bezeichnungzeugnis', 'zeugnisbezeichnung'], 255),
  textFeld('bezeichnungUeberweisungszeugnis', 'Bezeichnung Überweisungszeugnis', 'Anzeige und Zeugnis',
    ['bezeichnungueberweisungszeugnis', 'bezeichnungüzeugnis'], 255),
  zahlFeld('sortierung', 'Sortierung', 'Anzeige und Zeugnis', ['sortierung', 'sortierungs1']),
  zahlFeld('maxZeichenInFachbemerkungen', 'Max. Zeichen Fachbemerkung', 'Anzeige und Zeugnis', ['maxzeicheninfachbemerkungen']),

  textFeld('aufgabenfeld', 'Aufgabenfeld', 'Fachliche Merkmale', ['aufgabenfeld'], 2),
  {
    key: 'bilingualeSprache', label: 'Unterrichtssprache', category: 'Fachliche Merkmale', required: false, type: 'string',
    aliases: ['bilingualesprache', 'unterrichtssprache', 'unterrichtsprache'],
    validate: v => !v.trim() || v.trim().toLowerCase() in UNTERRICHTSSPRACHEN
      ? null : 'Unbekannte Sprache (z. B. E oder Englisch)',
  },

  ...JA_NEIN_FELDER.map(([key, label, category, aliases]): FieldDefinition =>
    ({ key, label, category, required: false, type: 'boolean', aliases, validate: jaNein })),
]

export const faecherSchema: ImportModule = {
  id: 'faecher',
  entityType: 'faecher',
  moduleType: 'stammdaten',
  label: 'Fächer',
  description: 'Fächer anlegen: Kürzel, Bezeichnung, Statistikschlüssel',
  icon: 'pi pi-book',
  fields,

  /** Leere Zellen werden nicht gesendet */
  toApiPayload(row: MappedRow): Record<string, unknown> {
    const wert = (key: string) => String(row[key] ?? '').trim()
    const payload: Record<string, unknown> = {
      // Ohne diese beiden Angaben soll ein neues Fach sichtbar sein und hinten einsortiert werden
      istSichtbar: true,
      sortierung: 32000,
    }
    for (const field of fields) {
      const v = wert(field.key)
      if (!v) continue
      if (field.type === 'boolean') payload[field.key] = parseJaNein(v)
      else if (field.type === 'number') payload[field.key] = parseGanzzahl(v)
      else if (field.key === 'bilingualeSprache') payload[field.key] = UNTERRICHTSSPRACHEN[v.toLowerCase()]
      else payload[field.key] = v
    }
    return payload
  },
}
