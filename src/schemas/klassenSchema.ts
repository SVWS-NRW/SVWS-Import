import type { ImportModule, MappedRow, ImportContext, FieldDefinition } from '@/models/ImportSchema'
import { klasseWertFehler, findeKlassenJahrgang, findeKlassenlehrer, type KlasseImportRow } from '@/models/Klassen'
import { pruefeJaNeinFeld } from '@/utils/jaNein'
import { createKlasse, fetchJahrgaenge, fetchLehrkraefte, type UploadResult } from '@/services/svwsService'
import { useSchuleStore } from '@/stores/schule'

const MAX_KUERZEL = 15
const MAX_BESCHREIBUNG = 150

const text = (max: number) => (v: string): string | null =>
  v.trim().length > max ? `Höchstens ${max} Zeichen` : null

const wert = (row: MappedRow, key: string) => String(row[key] ?? '').trim()

/** Die Zeile in der Form des Direktimports; nicht zugeordnete Spalten sind leer */
function alsKlassenZeile(werte: Record<string, string>): KlasseImportRow {
  return {
    _id: '', _valid: true, _errors: [], _sent: false,
    kuerzel: '', kuerzelStatistik: '', beschreibung: '', jahrgang: '', idJahrgang: null,
    folgeklasse: '', klassenlehrer: '', idKlassenlehrer: null,
    orgForm: '', klassenart: '', gliederung: '', fachklasse: '',
    parallelitaet: '', sortierung: '', teilstandort: '',
    noteneingabeGesperrt: '', verwendungAnkreuzkompetenzen: '', beginnSommersemester: '',
    jahr: '', abschnitt: '',
    ...werte,
  }
}

/** Dieselbe Prüfung wie in der Kachel „Klassen“, bezogen auf ein einzelnes Feld */
const wertPruefung = (key: string) => (v: string): string | null =>
  klasseWertFehler(alsKlassenZeile({ [key]: v }))[0] ?? null

const feld = (key: string, label: string, category: string, aliases: string[], extra: Partial<FieldDefinition> = {}): FieldDefinition =>
  ({ key, label, category, required: false, type: 'string', aliases, ...extra })

const jaNeinFeld = (key: string, label: string, aliases: string[]) =>
  feld(key, label, 'Weitere Angaben', aliases, { type: 'boolean', validate: pruefeJaNeinFeld, hint: 'J/N' })

const fields: FieldDefinition[] = [
  feld('kuerzel', 'Kürzel', 'Klasse', ['kuerzel', 'kürzel', 'internbez'], { required: true, validate: text(MAX_KUERZEL) }),
  feld('beschreibung', 'Beschreibung', 'Klasse', ['beschreibung', 'sonstigebez', 'sonstigebezeichnung'], { validate: text(MAX_BESCHREIBUNG) }),
  feld('jahrgang', 'Jahrgang', 'Klasse', ['jahrgang', 'jahrgangsstufe', 'jg'], {
    hint: 'Kürzel des Jahrgangs; leer = jahrgangsübergreifend',
    validate: (v, context) => {
      const schule = context?.kataloge?.klassenSchule
      return !schule || !v.trim() || findeKlassenJahrgang(schule.jahrgaenge, v) ? null : 'Jahrgang ist in SVWS nicht vorhanden'
    },
  }),
  feld('klassenlehrer', 'Klassenleitung', 'Klasse', ['klassenlehrer', 'klassenlehrkraft', 'klassenleitung', 'kl'], {
    hint: 'Kürzel der Lehrkraft',
    validate: (v, context) => {
      const schule = context?.kataloge?.klassenSchule
      return !schule || !v.trim() || findeKlassenlehrer(schule.lehrkraefte, v) ? null : 'Lehrkraft ist in SVWS nicht vorhanden'
    },
  }),

  // Nur zum Vorschlagen und Prüfen des Zielabschnitts; gesendet wird in den im letzten Schritt gewählten
  feld('jahr', 'Schuljahr laut Datei', 'Abschnitt laut Datei', ['schuljahr', 'jahr'], { type: 'number' }),
  feld('abschnitt', 'Abschnitt laut Datei', 'Abschnitt laut Datei', ['abschnitt', 'halbjahr'], { type: 'number' }),

  feld('parallelitaet', 'Parallelität', 'Weitere Angaben', ['parallelitaet', 'parallelität'], { validate: wertPruefung('parallelitaet') }),
  feld('sortierung', 'Sortierung', 'Weitere Angaben', ['sortierung'], { type: 'number', validate: wertPruefung('sortierung') }),
  feld('teilstandort', 'Teilstandort', 'Weitere Angaben', ['teilstandort'], { validate: wertPruefung('teilstandort'), hint: 'Muss in SVWS vorhanden sein' }),
  jaNeinFeld('noteneingabeGesperrt', 'Noteneingabe gesperrt', ['noteneingabegesperrt']),
  jaNeinFeld('verwendungAnkreuzkompetenzen', 'Ankreuzkompetenzen', ['verwendungankreuzkompetenzen']),
  jaNeinFeld('beginnSommersemester', 'Beginn Sommersemester', ['beginnsommersemester']),
]

export const klassenSchema: ImportModule = {
  id: 'klassen',
  entityType: 'klassen',
  moduleType: 'stammdaten',
  label: 'Klassen',
  description: 'Klassen anlegen: Bezeichnung, Jahrgang, Klassenleitung',
  icon: 'pi pi-sitemap',
  fields,
  brauchtAbschnitt: true,

  /** Jahrgänge und Lehrkräfte der Schule, um Kürzel in IDs umzusetzen */
  async ladeKataloge() {
    const schuleStore = useSchuleStore()
    const [jahrgaenge, lehrkraefte] = await Promise.all([
      fetchJahrgaenge(),
      fetchLehrkraefte(),
      schuleStore.loaded ? Promise.resolve() : schuleStore.fetch(),
    ])
    return { klassenSchule: { jahrgaenge, lehrkraefte } }
  },

  /** Wie in der Kachel „Klassen“: anlegen und anschließend die Klassenleitung setzen */
  async sende(row: MappedRow, context: ImportContext): Promise<UploadResult> {
    const schule = context.kataloge?.klassenSchule
    if (!schule) return { success: false, error: 'Jahrgänge und Lehrkräfte wurden nicht geladen. Bitte die Datei erneut laden.' }
    if (!context.idSchuljahresabschnitt) return { success: false, error: 'Kein Schuljahresabschnitt gewählt' }

    const zeile = alsKlassenZeile(Object.fromEntries(fields.map(f => [f.key, wert(row, f.key)])))
    // Nie ohne eine angegebene Zuordnung anlegen
    if (zeile.jahrgang) {
      const jahrgang = findeKlassenJahrgang(schule.jahrgaenge, zeile.jahrgang)
      if (!jahrgang) return { success: false, error: `Jahrgang „${zeile.jahrgang}“ ist in SVWS nicht vorhanden` }
      zeile.idJahrgang = jahrgang.id
    }
    if (zeile.klassenlehrer) {
      const lehrkraft = findeKlassenlehrer(schule.lehrkraefte, zeile.klassenlehrer)
      if (!lehrkraft) return { success: false, error: `Lehrkraft „${zeile.klassenlehrer}“ ist in SVWS nicht vorhanden` }
      zeile.idKlassenlehrer = lehrkraft.id
    }
    return createKlasse(zeile, context.idSchuljahresabschnitt)
  },
}
