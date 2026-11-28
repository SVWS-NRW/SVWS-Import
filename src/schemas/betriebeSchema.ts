import type { ImportModule, MappedRow, ImportContext, FieldDefinition } from '@/models/ImportSchema'
import type { BetriebImportRow } from '@/models/Betriebe'
import { createBetrieb, type UploadResult } from '@/services/svwsService'
import { fetchOrteKatalog, resolveWohnortId } from '@/services/katalogService'
import { splitStrasseHausnummer } from '@/utils/csvParser'
import { pruefeJaNeinFeld } from '@/utils/jaNein'

const wert = (row: Partial<MappedRow>, key: string) => String(row[key] ?? '').trim()

/** Längen laut Datenbank des SVWS-Servers */
const text = (max: number) => (v: string): string | null =>
  v.trim().length > max ? `Höchstens ${max} Zeichen` : null

const feld = (key: string, label: string, category: string, aliases: string[], extra: Partial<FieldDefinition> = {}): FieldDefinition =>
  ({ key, label, category, required: false, type: 'string', aliases, ...extra })

const jaNeinFeld = (key: string, label: string, aliases: string[]) =>
  feld(key, label, 'Merkmale', aliases, { type: 'boolean', validate: pruefeJaNeinFeld, hint: 'J/N; leer = nein' })

/** PLZ und Ort ergeben nur zusammen eine Orts-ID. Ohne Treffer ginge die Angabe verloren. */
function ortFehler(row: Partial<MappedRow>, context?: ImportContext): string | null {
  const plz = wert(row, 'plz')
  const ort = wert(row, 'ort')
  if (!plz && !ort) return null
  if (!plz || !ort) return 'PLZ und Ort müssen zusammen angegeben werden'
  const orte = context?.kataloge?.orte
  return !orte || resolveWohnortId(orte, plz, ort) !== null ? null : `„${plz} ${ort}“ steht nicht im Ortskatalog`
}

const ortPruefung: FieldDefinition['validate'] = (_v, context, row) => (row ? ortFehler(row, context) : null)

const fields: FieldDefinition[] = [
  feld('name', 'Name', 'Betrieb', ['name', 'name1', 'betrieb', 'betriebsname', 'firma'], { required: true, validate: text(50) }),
  feld('nameZusatz', 'Namenszusatz', 'Betrieb', ['namezusatz', 'name2', 'zusatz', 'namenszusatz'], { validate: text(50) }),
  feld('branche', 'Branche', 'Betrieb', ['branche', 'branchenbezeichnung'], { validate: text(50) }),
  feld('bemerkungen', 'Bemerkungen', 'Betrieb', ['bemerkungen', 'bemerkung', 'notizen'], { validate: text(255) }),

  feld('strasse', 'Straße', 'Adresse', ['strasse', 'straße', 'street'], { validate: text(55) }),
  feld('hausnummer', 'Hausnummer', 'Adresse', ['hausnummer', 'hnr', 'hausnr'], { validate: text(10) }),
  feld('hausnummerZusatz', 'Hausnummer-Zusatz', 'Adresse', ['hausnummerzusatz', 'hausnrz', 'adresszusatz'], { validate: text(30) }),
  feld('plz', 'PLZ', 'Adresse', ['plz', 'postleitzahl'], { validate: ortPruefung }),
  feld('ort', 'Ort', 'Adresse', ['ort', 'wohnort', 'stadt'], { validate: ortPruefung }),

  feld('telefon1', 'Telefon 1', 'Kontakt', ['telefon1', 'telefonnr.1', 'telefonnr. 1', 'telefon', 'tel'], { validate: text(20) }),
  feld('telefon2', 'Telefon 2', 'Kontakt', ['telefon2', 'telefonnr.2', 'telefonnr. 2'], { validate: text(20) }),
  feld('fax', 'Fax', 'Kontakt', ['fax', 'faxnummer'], { validate: text(20) }),
  feld('eMail', 'E-Mail', 'Kontakt', ['email', 'e-mail', 'mail', 'emailadresse'], { validate: text(100) }),

  jaNeinFeld('istAusbildungsbetrieb', 'Ausbildungsbetrieb', ['ausbildungsbetrieb', 'istausbildungsbetrieb']),
  jaNeinFeld('istMassnahmentraeger', 'Maßnahmenträger', ['massnahmentraeger', 'maßnahmenträger', 'istmassnahmentraeger']),
  jaNeinFeld('belehrungNachISGErforderlich', 'Belehrung nach ISG', ['belehrungnachisgerforderlich', 'belehrungnachisg', 'belehrungisg']),
  jaNeinFeld('erweitertesFuehrungszeugnisErforderlich', 'Erweitertes Führungszeugnis',
    ['erweitertesfuehrungszeugniserforderlich', 'erweitertesfuehrungszeugnis', 'erweitertesführungszeugnis', 'fuehrungszeugnis']),
  jaNeinFeld('bietetPraktikumsplaetzeAn', 'Praktikumsplätze', ['bietetpraktikumsplaetzean', 'praktikumsplaetze', 'praktikumsplätze']),
]

export const betriebeSchema: ImportModule = {
  id: 'betriebe',
  entityType: 'betriebe',
  moduleType: 'stammdaten',
  label: 'Betriebe',
  description: 'Ausbildungsbetriebe anlegen: Name, Adresse, Kontakt, Merkmale',
  icon: 'pi pi-building',
  fields,

  /** Hausnummer aus der Straße abtrennen, wenn keine eigene angegeben ist – sichtbar in „Prüfen“ */
  ergaenzeZeile(row: MappedRow): Record<string, string> {
    if (wert(row, 'hausnummer')) return {}
    const [strasse, hausnummer] = splitStrasseHausnummer(wert(row, 'strasse'))
    return hausnummer ? { strasse, hausnummer } : {}
  },

  /** Der Ortskatalog ist nötig, um PLZ und Ort umzusetzen */
  async ladeKataloge() {
    return { orte: await fetchOrteKatalog() }
  },

  /** Wie in der Kachel „Betriebe“: anlegen und anschließend Adresse und Ort setzen */
  async sende(row: MappedRow, context: ImportContext): Promise<UploadResult> {
    // Nie ohne eine angegebene Adresse anlegen
    const fehler = ortFehler(row, context)
    if (fehler) return { success: false, error: fehler }
    if ((wert(row, 'plz') || wert(row, 'ort')) && !context.kataloge?.orte) {
      return { success: false, error: 'Der Ortskatalog wurde nicht geladen. Bitte die Datei erneut laden.' }
    }
    const zeile = Object.fromEntries(fields.map(f => [f.key, wert(row, f.key)])) as unknown as BetriebImportRow
    return createBetrieb(zeile, context.kataloge?.orte)
  },
}
