import { parseJaNein } from '@/utils/jaNein'
import { landesschulWerte, type CoreTypeEintrag, type LandesschulEintrag } from './WeitereKataloge'

/** Reiter der Kachel „Schule“ */
export type SchulFeldGruppe = 'adresse' | 'merkmale'

export type SchulFeldTyp = 'text' | 'janein' | 'katalog'

/** Landeskataloge der Schulmerkmale (Namen wie in allinone.json) */
export type SchulMerkmalKatalog =
  | 'FormGebundenerGanztag'
  | 'FormOffenerGanztag'
  | 'FormBilingualerUnterricht'
  | 'Talentschule'
  | 'Reformpaedagogik'

export interface SchulMerkmalEintrag extends CoreTypeEintrag {
  /** Schulformen, für die der Eintrag zulässig ist; ohne Angabe für alle */
  schulformen: string[] | null
}

/** Im Schuljahr gültige Einträge je Katalog; fehlt ein Katalog, kennt der Server ihn nicht */
export type SchulMerkmalKataloge = Partial<Record<SchulMerkmalKatalog, SchulMerkmalEintrag[]>>

export interface SchulFeld {
  /** Attribut in SchuleStammdaten (GET/PATCH /db/{schema}/schule/stammdaten) */
  feld: string
  titel: string
  gruppe: SchulFeldGruppe
  typ: SchulFeldTyp
  /** Spaltennamen in der Importdatei; der Feldname selbst wird immer erkannt */
  aliase?: string[]
  maxLaenge?: number
  katalog?: SchulMerkmalKatalog
  /** Schulformen, an denen es das Merkmal gibt (wie im SVWS-Webclient); ohne Angabe an allen */
  schulformen?: string[]
}

/** Darf nicht geleert werden (SchuleStammdaten.bezeichnung1 ist Pflicht) */
const PFLICHTFELDER = new Set(['bezeichnung1'])

export const SCHUL_FELDER: SchulFeld[] = [
  { feld: 'bezeichnung1', titel: 'Bezeichnung 1', gruppe: 'adresse', typ: 'text', aliase: ['name1', 'schulname', 'name'], maxLaenge: 50 },
  { feld: 'bezeichnung2', titel: 'Bezeichnung 2', gruppe: 'adresse', typ: 'text', aliase: ['name2'], maxLaenge: 50 },
  { feld: 'bezeichnung3', titel: 'Bezeichnung 3', gruppe: 'adresse', typ: 'text', aliase: ['name3'], maxLaenge: 50 },
  { feld: 'strassenname', titel: 'Straße', gruppe: 'adresse', typ: 'text', aliase: ['strasse'], maxLaenge: 55 },
  { feld: 'hausnummer', titel: 'Hausnummer', gruppe: 'adresse', typ: 'text', aliase: ['hausnr'], maxLaenge: 10 },
  { feld: 'hausnummerZusatz', titel: 'Hausnummer-Zusatz', gruppe: 'adresse', typ: 'text', aliase: ['hausnrzusatz', 'zusatzhausnummer'], maxLaenge: 30 },
  { feld: 'plz', titel: 'PLZ', gruppe: 'adresse', typ: 'text', aliase: ['postleitzahl'], maxLaenge: 10 },
  { feld: 'ort', titel: 'Ort', gruppe: 'adresse', typ: 'text', maxLaenge: 50 },
  { feld: 'telefon', titel: 'Telefon', gruppe: 'adresse', typ: 'text', maxLaenge: 20 },
  { feld: 'fax', titel: 'Fax', gruppe: 'adresse', typ: 'text', maxLaenge: 20 },
  { feld: 'email', titel: 'E-Mail', gruppe: 'adresse', typ: 'text', aliase: ['mail'], maxLaenge: 100 },
  { feld: 'webAdresse', titel: 'Homepage', gruppe: 'adresse', typ: 'text', aliase: ['homepage', 'web', 'url', 'internet'], maxLaenge: 100 },

  {
    feld: 'idGebundenerGanztag', titel: 'Form des gebundenen Ganztags', gruppe: 'merkmale', typ: 'katalog',
    katalog: 'FormGebundenerGanztag', aliase: ['gebundenerganztag', 'ganztag'],
    schulformen: ['G', 'H', 'V', 'S', 'R', 'PS', 'SK', 'GE', 'FW', 'HI', 'WF', 'GY', 'KS', 'SR', 'SG'],
  },
  {
    feld: 'istOffenerGanztag', titel: 'Offener Ganztag', gruppe: 'merkmale', typ: 'janein', aliase: ['offenerganztag'],
    schulformen: ['G', 'V', 'S', 'PS', 'FW', 'HI', 'WF', 'KS'],
  },
  {
    feld: 'idFormOffenerGanztag', titel: 'Form des offenen Ganztags', gruppe: 'merkmale', typ: 'katalog',
    katalog: 'FormOffenerGanztag', aliase: ['formoffenerganztag'],
    schulformen: ['G', 'V', 'S', 'PS', 'FW', 'HI', 'WF', 'KS'],
  },
  {
    feld: 'idBilingualerUnterricht', titel: 'Bilingualer Unterricht', gruppe: 'merkmale', typ: 'katalog',
    katalog: 'FormBilingualerUnterricht', aliase: ['bilingualerunterricht', 'bilingual'],
    schulformen: ['G', 'R', 'PS', 'SK', 'GE', 'GY', 'BK', 'SR', 'SG'],
  },
  {
    feld: 'hatRealschuleHauptschulbildungsgang', titel: 'Hauptschulbildungsgang (§ 15 Abs. 5 SchulG)', gruppe: 'merkmale', typ: 'janein',
    aliase: ['hauptschulbildungsgang'], schulformen: ['R'],
  },
  {
    feld: 'hatKonfessionelleKooperation', titel: 'Konfessionelle Kooperation', gruppe: 'merkmale', typ: 'janein',
    aliase: ['konfessionellekooperation'],
    schulformen: ['G', 'H', 'V', 'S', 'R', 'PS', 'SK', 'GE', 'FW', 'HI', 'WF', 'GY', 'WB', 'BK', 'KS', 'SR', 'SG', 'SB'],
  },
  {
    feld: 'idTalentschule', titel: 'Talentschule', gruppe: 'merkmale', typ: 'katalog', katalog: 'Talentschule',
    aliase: ['talentschule'], schulformen: ['H', 'R', 'SK', 'GE', 'GY', 'BK'],
  },
  {
    feld: 'idReformpaedagogik', titel: 'Reformpädagogik', gruppe: 'merkmale', typ: 'katalog', katalog: 'Reformpaedagogik',
    aliase: ['reformpaedagogik'], schulformen: ['G', 'H', 'V', 'S', 'R', 'PS', 'SK', 'GE', 'GY', 'KS', 'SR', 'SG'],
  },
  {
    feld: 'istJva', titel: 'Unterricht in einer JVA', gruppe: 'merkmale', typ: 'janein', aliase: ['jva'],
    schulformen: ['BK', 'SB'],
  },
]

export function gibtEsFeld(f: SchulFeld, schulform: string | null | undefined): boolean {
  return !f.schulformen || f.schulformen.includes(schulform ?? '')
}

const t = (wert: unknown): string => (typeof wert === 'string' ? wert.trim() : '')

/** Katalogeintrag zu Schlüssel, Kürzel oder Text (ohne Groß-/Kleinschreibung) */
export function findeMerkmal(eintraege: SchulMerkmalEintrag[], wert: string): SchulMerkmalEintrag | undefined {
  const w = wert.trim().toLowerCase()
  return eintraege.find(e => e.schluessel.toLowerCase() === w || e.kuerzel.toLowerCase() === w)
    ?? eintraege.find(e => e.text.toLowerCase() === w)
}

/** Aktueller Wert aus SVWS als Text für Anzeige und Vergleich */
export function aktuellerWert(f: SchulFeld, stammdaten: Record<string, unknown>, kataloge: SchulMerkmalKataloge): string {
  const wert = stammdaten[f.feld]
  if (f.typ === 'janein') return wert === true ? 'ja' : wert === false ? 'nein' : ''
  if (f.typ === 'katalog') {
    if (typeof wert !== 'number') return ''
    return kataloge[f.katalog!]?.find(e => e.id === wert)?.text ?? `ID ${wert}`
  }
  return t(wert)
}

export interface SchulFeldPruefung {
  /** Wert für den PATCH; undefined bei Fehlern */
  apiWert?: string | number | boolean | null
  fehler?: string
  /** Wert unterscheidet sich vom aktuellen in SVWS */
  aenderung: boolean
}

/** Prüft einen neuen Wert; ein leerer Wert leert das Feld (außer bei Pflichtfeldern, Ja/Nein- und Katalogfeldern) */
export function pruefeSchulFeld(
  f: SchulFeld,
  roh: string,
  stammdaten: Record<string, unknown>,
  kataloge: SchulMerkmalKataloge,
  schulform: string | null | undefined,
): SchulFeldPruefung {
  const wert = roh.trim()
  if (f.typ === 'text') {
    if (!wert && PFLICHTFELDER.has(f.feld)) return { fehler: `${f.titel} darf nicht leer sein`, aenderung: false }
    if (f.maxLaenge && wert.length > f.maxLaenge) return { fehler: `${f.titel} zu lang (max. ${f.maxLaenge} Zeichen)`, aenderung: false }
    return { apiWert: wert || null, aenderung: wert !== t(stammdaten[f.feld]) }
  }
  if (!wert) return { fehler: 'Wert fehlt', aenderung: false }
  if (f.typ === 'janein') {
    const b = parseJaNein(wert)
    if (b === null) return { fehler: `„${wert}“ ist kein J/N-Wert`, aenderung: false }
    return { apiWert: b, aenderung: b !== stammdaten[f.feld] }
  }
  const eintraege = kataloge[f.katalog!]
  if (!eintraege) return { fehler: `Der SVWS-Server kennt den Katalog ${f.katalog} nicht`, aenderung: false }
  const e = findeMerkmal(eintraege, wert)
  if (!e) return { fehler: `„${wert}“ steht nicht im Katalog`, aenderung: false }
  if (e.schulformen && !e.schulformen.includes(schulform ?? '')) {
    return { fehler: `„${e.text}“ ist an der Schulform ${schulform} nicht zulässig`, aenderung: false }
  }
  return { apiWert: e.id, aenderung: e.id !== stammdaten[f.feld] }
}

/** Wert für das Eingabefeld: Text, ja/nein oder Schlüssel des Katalogeintrags */
export function eingabeWert(f: SchulFeld, stammdaten: Record<string, unknown>, kataloge: SchulMerkmalKataloge): string {
  const wert = stammdaten[f.feld]
  if (f.typ === 'katalog') return kataloge[f.katalog!]?.find(e => e.id === wert)?.schluessel ?? ''
  return aktuellerWert(f, stammdaten, kataloge)
}

/** Adressdaten der Schule aus der Landesschulliste */
export function adresseAusLandesliste(sk: LandesschulEintrag): Record<string, string> {
  const w = landesschulWerte(sk)
  return {
    bezeichnung1: t(sk.ABez1),
    bezeichnung2: t(sk.ABez2),
    bezeichnung3: t(sk.ABez3),
    strassenname: w.strassenname,
    hausnummer: w.hausnummer,
    hausnummerZusatz: w.zusatzHausnummer,
    plz: w.plz,
    ort: w.ort,
    telefon: w.telefon,
    fax: w.fax,
    email: w.email,
  }
}
