import { parseJaNein } from '@/utils/jaNein'

/** Kataloge der Kachel „Weitere Kataloge“; jeder hat einen eigenen Reiter */
export type KatalogArt =
  | 'foerderschwerpunkte'
  | 'fachklassen'
  | 'religionen'
  | 'erzieherarten'
  | 'telefonarten'
  | 'haltestellen'
  | 'fahrschuelerarten'
  | 'entlassgruende'
  | 'kindergaerten'
  | 'schulen'
  | 'teilstandorte'

/** Schulformen, an denen es Fachklassen gibt (Kürzel im SVWS) */
export const SCHULFORMEN_MIT_FACHKLASSEN = ['BK', 'SB']

/**
 * Schulformen mit Primarstufe: laut Jahrgangskatalog die Schulformen mit den Jahrgängen 01 bis 04,
 * ohne BK und SB (dort stehen die Kürzel für die Jahre der Bildungsgänge)
 */
export const SCHULFORMEN_MIT_PRIMARSTUFE = ['G', 'PS', 'S', 'KS', 'V', 'FW', 'HI', 'WF']

// ── Einträge aus der Datenbank ───────────────────────────────────────────────

/** GET /db/{schema}/foerderschwerpunkte (FoerderschwerpunktEintrag) */
export interface FoerderschwerpunktDetails {
  id: number
  bezeichnung: string
  kuerzelStatistik: string
  sortierung: number
  istSichtbar: boolean
}

/** GET /db/{schema}/fachklassen (FachklasseEintrag) */
export interface FachklasseDetails {
  id: number
  bezeichnung: string | null
  bezeichnungWeiblich: string | null
  kuerzel: string | null
  idFachklasse: number | null
  idSchulgliederung: number | null
  idDqrNiveau: number | null
  sortierung: number
  istSichtbar: boolean
}

/** GET /db/{schema}/schule/religionen (ReligionEintrag) */
export interface ReligionDetails {
  id: number
  bezeichnung: string | null
  bezeichnungZeugnis: string | null
  idReligion: number | null
  sortierung: number
  istSichtbar: boolean
}

/** GET /db/{schema}/haltestellen (Haltestelle) */
export interface HaltestelleDetails {
  id: number
  bezeichnung: string
  entfernungSchule: number | null
  sortierung: number
  istSichtbar: boolean
}

/** Katalogeintrag, der nur aus Bezeichnung, Sortierung und Sichtbarkeit besteht */
export interface BezeichnungDetails {
  id: number
  bezeichnung: string
  sortierung: number
  istSichtbar: boolean
}

/** GET /db/{schema}/schueler/fahrschuelerarten (Fahrschuelerart) */
export type FahrschuelerartDetails = BezeichnungDetails

/** GET /db/{schema}/schule/erzieherarten (Erzieherart) */
export type ErzieherartDetails = BezeichnungDetails

/** GET /db/{schema}/schule/telefonarten (Telefonart) */
export type TelefonartDetails = BezeichnungDetails

/** GET /db/{schema}/entlassgruende (KatalogEntlassgrund) */
export type EntlassgrundDetails = BezeichnungDetails

/** GET /db/{schema}/kindergaerten (Kindergarten) */
export interface KindergartenDetails {
  id: number
  bezeichnung: string
  strassenname: string | null
  hausNr: string | null
  hausNrZusatz: string | null
  plz: string | null
  ort: string | null
  tel: string | null
  email: string | null
  bemerkung: string | null
  sortierung: number
  istSichtbar: boolean
}

/** GET /db/{schema}/schule/schulen (SchulEintrag) */
export interface SchuleDetails {
  id: number
  kuerzel: string | null
  kurzbezeichnung: string | null
  schulnummerStatistik: string | null
  name: string
  idSchulform: number | null
  strassenname: string | null
  hausnummer: string | null
  zusatzHausnummer: string | null
  plz: string | null
  ort: string | null
  telefon: string | null
  email: string | null
  sortierung: number
  istSichtbar: boolean
}

/** GET /db/{schema}/schule/teilstandorte (Teilstandort); Schlüssel ist das Adressmerkmal */
export interface TeilstandortDetails {
  adrMerkmal: string
  plz: string | null
  ort: string | null
  strassenname: string | null
  hausNr: string | null
  hausNrZusatz: string | null
  bemerkung: string | null
  kuerzel: string | null
}

export interface KatalogEintraege {
  foerderschwerpunkte: FoerderschwerpunktDetails
  fachklassen: FachklasseDetails
  religionen: ReligionDetails
  erzieherarten: ErzieherartDetails
  telefonarten: TelefonartDetails
  haltestellen: HaltestelleDetails
  fahrschuelerarten: FahrschuelerartDetails
  entlassgruende: EntlassgrundDetails
  kindergaerten: KindergartenDetails
  schulen: SchuleDetails
  teilstandorte: TeilstandortDetails
}

export type KatalogEintrag = KatalogEintraege[KatalogArt]

// ── Kataloge des Landes (allinone.json) ──────────────────────────────────────

export interface CoreTypeEintrag {
  id: number
  schluessel: string
  kuerzel: string
  text: string
}

export interface GliederungEintrag extends CoreTypeEintrag {
  istBK: boolean
  bkIndex: number | null
}

export interface FachklasseKatalogEintrag extends CoreTypeEintrag {
  bkIndex: number
  /** Fachklassenschlüssel und Anhang, zusammen z. B. „101“ und „00“ */
  fkSchluessel: string
  fkSchluessel2: string
  bezeichnungM: string | null
  bezeichnungW: string | null
  ebene1: string | null
  ebene2: string | null
  ebene3: string | null
  /** Schlüssel des DQR-Niveaus, z. B. DQR_NIVEAU_4 */
  dqrNiveau: string | null
}

/**
 * Landeskataloge zum Prüfen der Importzeilen. Die Maps nach Kürzel enthalten nur die
 * im Schuljahr gültigen Einträge, die Maps nach ID alle (für die Anzeige vorhandener Einträge).
 */
export interface KatalogKontext {
  schuljahr: number
  /** Statistik-Kürzel (groß) → Förderschwerpunkt */
  foerderschwerpunkte: Map<string, CoreTypeEintrag>
  /** Statistik-Kürzel (groß) → Religion */
  religionen: Map<string, CoreTypeEintrag>
  religionenById: Map<number, CoreTypeEintrag>
  /** Kürzel (groß) → Schulgliederung */
  gliederungen: Map<string, GliederungEintrag>
  gliederungenById: Map<number, GliederungEintrag>
  /** fachklasseSchluessel(bkIndex, Fachklassenschlüssel mit Anhang) → Fachklasse */
  fachklassen: Map<string, FachklasseKatalogEintrag>
  fachklassenById: Map<number, FachklasseKatalogEintrag>
  /** Schlüssel des DQR-Niveaus → ID */
  dqrNiveaus: Map<string, number>
  /** Kürzel und Schlüssel (groß) → Schulform; für Schulnummern, die mit 1 beginnen */
  schulformen: Map<string, CoreTypeEintrag>
  schulformenById: Map<number, CoreTypeEintrag>
  /** Kürzel und Schlüssel (groß) → Herkunftsschulform; für Schulnummern, die mit 9 beginnen */
  herkunftSchulformen: Map<string, CoreTypeEintrag>
  herkunftSchulformenById: Map<number, CoreTypeEintrag>
}

export function fachklasseSchluessel(bkIndex: number, fksMitAnhang: string): string {
  return `${bkIndex}|${fksMitAnhang}`
}

// ── Importzeilen ─────────────────────────────────────────────────────────────

/** Werte einer Importzeile, Schlüssel ist das Feld der Katalogspalte */
export type KatalogWerte = Record<string, string>

export interface KatalogImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  /** Eintrag steht bereits in der Datenbank */
  _vorhanden: boolean
  /** Fehlermeldung des Servers beim letzten Sendeversuch; wird beim Bearbeiten der Zeile verworfen */
  _serverError?: string
  werte: KatalogWerte
}

export type SpaltenTyp = 'text' | 'ganzzahl' | 'zahl' | 'janein'

export interface KatalogSpalte {
  feld: string
  titel: string
  /** Weitere Spaltennamen in der Importdatei; der Feldname selbst wird immer erkannt */
  aliase?: string[]
  pflicht?: boolean
  /** Pflichtfeld, das in der Datei fehlen darf, weil es sich aus anderen Quellen ergänzen lässt */
  inDateiOptional?: boolean
  maxLaenge?: number
  typ?: SpaltenTyp
  /** Spaltenbreite in Pixeln; ohne Angabe teilt sich die Spalte den Platz */
  breite?: number
  /** Kurzer Hinweis in der Spaltenüberschrift */
  tooltip?: string
}

export interface VorhandenSpalte<E> {
  titel: string
  wert(e: E, k: KatalogKontext): string | number | null
  breite?: number
}

/** Feld, das im Katalog nur einmal vorkommen darf (z. B. Kürzel) */
export interface EindeutigesFeld<E> {
  feld: string
  titel: string
  wert(e: E): string | null
}

export interface KatalogDefinition<E> {
  art: KatalogArt
  /** Beschriftung des Reiters */
  titel: string
  /** Wort für Meldungen, z. B. „Haltestellen angelegt“ */
  mehrzahl: string
  spalten: KatalogSpalte[]
  vorhandenSpalten: VorhandenSpalte<E>[]
  eindeutigeFelder?: EindeutigesFeld<E>[]
  /** Hinweistext über der Tabelle */
  hinweis: string
  /** Schlüssel für Doppelungen in der Datei und den Abgleich mit der Datenbank; leer, wenn er sich nicht bilden lässt */
  zeilenSchluessel(w: KatalogWerte, k: KatalogKontext): string
  eintragSchluessel(e: E, k: KatalogKontext): string
  /** Meldung, wenn zwei Zeilen denselben Schlüssel haben */
  doppeltMeldung: string
  /** Meldung, wenn der Eintrag schon in der Datenbank steht */
  vorhandenMeldung: string
  /** Fachliche Prüfungen; Pflichtfelder, Längen und Zahlformate prüft der Store */
  pruefe(w: KatalogWerte, k: KatalogKontext): string[]
  /** Body für den create-Endpunkt; wird nur für fehlerfreie Zeilen aufgerufen */
  payload(w: KatalogWerte, k: KatalogKontext): Record<string, unknown>
}

// ── Hilfsfunktionen ──────────────────────────────────────────────────────────

const t = (wert: string | null | undefined): string => (wert ?? '').trim()
const leerAlsNull = (wert: string | undefined): string | null => t(wert) || null
const klein = (wert: string | null | undefined): string => (wert ?? '').trim().toLowerCase()

export function ganzzahl(wert: string | undefined, standard: number): number {
  return t(wert) ? Number.parseInt(t(wert), 10) : standard
}

/** Dezimalzahl mit Punkt oder Komma */
export function dezimalzahl(wert: string | undefined): number | null {
  return t(wert) ? Number(t(wert).replace(',', '.')) : null
}

function jaNein(wert: string | undefined, standard: boolean): boolean {
  return parseJaNein(wert) ?? standard
}

const SORTIERUNG: KatalogSpalte = { feld: 'sortierung', titel: 'Sortierung', typ: 'ganzzahl', breite: 120 }
const SICHTBAR: KatalogSpalte = {
  feld: 'sichtbar',
  titel: 'Sichtbar',
  aliase: ['istsichtbar'],
  typ: 'janein',
  breite: 110,
  tooltip: 'J/N; leer = sichtbar',
}

const vorhandenSortierung = { titel: 'Sortierung', wert: (e: { sortierung: number }) => e.sortierung, breite: 120 }
const vorhandenSichtbar = { titel: 'Sichtbar', wert: (e: { istSichtbar: boolean }) => (e.istSichtbar ? 'ja' : 'nein'), breite: 100 }

// ── Förderschwerpunkte ───────────────────────────────────────────────────────

function foerderschwerpunkt(w: KatalogWerte, k: KatalogKontext): CoreTypeEintrag | undefined {
  return k.foerderschwerpunkte.get(t(w.kuerzel).toUpperCase())
}

const FOERDERSCHWERPUNKTE: KatalogDefinition<FoerderschwerpunktDetails> = {
  art: 'foerderschwerpunkte',
  titel: 'Förderschwerpunkte',
  mehrzahl: 'Förderschwerpunkte',
  spalten: [
    { feld: 'kuerzel', titel: 'Statistik-Kürzel', aliase: ['kuerzelstatistik', 'statistikkuerzel', 'statistikkrz'], pflicht: true, breite: 150 },
    { feld: 'bezeichnung', titel: 'Bezeichnung', maxLaenge: 50, tooltip: 'Leer = Bezeichnung aus dem Landeskatalog' },
    SORTIERUNG,
    SICHTBAR,
  ],
  vorhandenSpalten: [
    { titel: 'ID', wert: e => e.id, breite: 80 },
    { titel: 'Statistik-Kürzel', wert: e => e.kuerzelStatistik, breite: 150 },
    { titel: 'Bezeichnung', wert: e => e.bezeichnung },
    vorhandenSortierung,
    vorhandenSichtbar,
  ],
  hinweis: 'Statistik-Kürzel aus dem Landeskatalog, z. B. LB (Lernen), EZ (Emotionale und soziale Entwicklung), SB (Sprache) oder GB (Geistige Entwicklung). '
    + 'Ohne Bezeichnung wird die des Landeskatalogs übernommen. Die Bezeichnung darf in der Datenbank nur einmal vorkommen.',
  zeilenSchluessel: (w, k) => klein(t(w.bezeichnung) || foerderschwerpunkt(w, k)?.text),
  eintragSchluessel: e => klein(e.bezeichnung),
  doppeltMeldung: 'Bezeichnung kommt in der Datei mehrfach vor',
  vorhandenMeldung: 'Förderschwerpunkt mit dieser Bezeichnung ist bereits vorhanden',
  pruefe(w, k) {
    if (t(w.kuerzel) && !foerderschwerpunkt(w, k)) {
      return [`Statistik-Kürzel „${t(w.kuerzel)}“ steht im Schuljahr ${k.schuljahr}/${(k.schuljahr + 1) % 100} nicht im Landeskatalog`]
    }
    return []
  },
  payload: (w, k) => ({
    kuerzelStatistik: foerderschwerpunkt(w, k)!.schluessel,
    bezeichnung: t(w.bezeichnung) || foerderschwerpunkt(w, k)!.text,
    sortierung: ganzzahl(w.sortierung, 32000),
    istSichtbar: jaNein(w.sichtbar, true),
  }),
}

// ── Fachklassen ──────────────────────────────────────────────────────────────

function gliederung(w: KatalogWerte, k: KatalogKontext): GliederungEintrag | undefined {
  return k.gliederungen.get(t(w.gliederung).toUpperCase())
}

/**
 * Fachklasse zur Gliederung. Erkannt werden Fachklassenschlüssel mit Anhang („10100“, „101-00“)
 * sowie mit vorangestelltem BK-Index („10-10100“, „1010100“); der Index muss zur Gliederung passen.
 */
function fachklasse(w: KatalogWerte, k: KatalogKontext): { eintrag?: FachklasseKatalogEintrag; fehler?: string } {
  const g = gliederung(w, k)
  const roh = t(w.fachklasse)
  if (!g?.istBK || g.bkIndex === null || !roh) return {}
  const schluessel = roh.replace(/[^0-9A-Za-z]/g, '').toUpperCase()
  if (schluessel.length < 5) return { fehler: `Fachklasse „${roh}“: Fachklassenschlüssel mit Anhang erwartet, z. B. 101-00` }
  const fks = schluessel.slice(-5)
  const index = schluessel.slice(0, -5)
  if (index && Number(index) !== g.bkIndex) {
    return { fehler: `Fachklasse „${roh}“ gehört zum BK-Index ${index}, die Gliederung ${g.kuerzel} zum BK-Index ${g.bkIndex}` }
  }
  const eintrag = k.fachklassen.get(fachklasseSchluessel(g.bkIndex, fks))
  if (!eintrag) return { fehler: `Fachklasse ${fks.slice(0, 3)}-${fks.slice(3)} gibt es in der Gliederung ${g.kuerzel} nicht` }
  return { eintrag }
}

const FACHKLASSEN: KatalogDefinition<FachklasseDetails> = {
  art: 'fachklassen',
  titel: 'Fachklassen',
  mehrzahl: 'Fachklassen',
  spalten: [
    { feld: 'gliederung', titel: 'Gliederung', aliase: ['schulgliederung', 'bildungsgang'], pflicht: true, breite: 120 },
    { feld: 'fachklasse', titel: 'Fachklasse', aliase: ['fachklassenschluessel', 'fks', 'schluessel'], pflicht: true, breite: 130, tooltip: 'Fachklassenschlüssel mit Anhang, z. B. 101-00' },
    { feld: 'kuerzel', titel: 'Kürzel', maxLaenge: 100, breite: 120 },
    { feld: 'bezeichnung', titel: 'Bezeichnung', maxLaenge: 100, tooltip: 'Leer = Bezeichnung aus dem Landeskatalog' },
    { feld: 'bezeichnungWeiblich', titel: 'Bezeichnung weiblich', aliase: ['bezeichnungw'], maxLaenge: 100, tooltip: 'Leer = Bezeichnung aus dem Landeskatalog' },
    SORTIERUNG,
    SICHTBAR,
  ],
  vorhandenSpalten: [
    { titel: 'ID', wert: e => e.id, breite: 80 },
    { titel: 'Gliederung', wert: (e, k) => k.gliederungenById.get(e.idSchulgliederung ?? -1)?.kuerzel ?? '', breite: 120 },
    {
      titel: 'Fachklasse',
      wert: (e, k) => {
        const f = k.fachklassenById.get(e.idFachklasse ?? -1)
        return f ? `${f.fkSchluessel}-${f.fkSchluessel2}` : ''
      },
      breite: 130,
    },
    { titel: 'Kürzel', wert: e => e.kuerzel, breite: 120 },
    { titel: 'Bezeichnung', wert: e => e.bezeichnung },
    vorhandenSichtbar,
  ],
  eindeutigeFelder: [{ feld: 'kuerzel', titel: 'Kürzel', wert: e => e.kuerzel }],
  hinweis: 'Gliederung als Kürzel (z. B. A01, B06, C03) und Fachklassenschlüssel mit Anhang (z. B. 101-00). '
    + 'Die Fachklasse muss zur Gliederung passen. Leere Bezeichnungen, Berufsebenen und das DQR-Niveau werden aus dem Landeskatalog übernommen.',
  zeilenSchluessel(w, k) {
    const g = gliederung(w, k)
    const f = fachklasse(w, k).eintrag
    return g && f ? `${g.id}|${f.id}` : ''
  },
  eintragSchluessel: e => `${e.idSchulgliederung}|${e.idFachklasse}`,
  doppeltMeldung: 'Gliederung und Fachklasse kommen in der Datei mehrfach vor',
  vorhandenMeldung: 'Fachklasse ist in dieser Gliederung bereits vorhanden',
  pruefe(w, k) {
    const fehler: string[] = []
    const g = gliederung(w, k)
    if (t(w.gliederung) && !g) fehler.push(`Gliederung „${t(w.gliederung)}“ steht nicht im Landeskatalog`)
    else if (g && !g.istBK) fehler.push(`Gliederung ${g.kuerzel} ist keine Gliederung des Berufskollegs`)
    const f = fachklasse(w, k)
    if (f.fehler) fehler.push(f.fehler)
    if (/\s/.test(t(w.kuerzel))) fehler.push('Kürzel darf keine Leerzeichen enthalten')
    return fehler
  },
  payload(w, k) {
    const f = fachklasse(w, k).eintrag!
    return {
      bezeichnung: t(w.bezeichnung) || f.bezeichnungM || f.text,
      bezeichnungWeiblich: t(w.bezeichnungWeiblich) || f.bezeichnungW || f.text,
      kuerzel: leerAlsNull(w.kuerzel),
      idFachklasse: f.id,
      idSchulgliederung: gliederung(w, k)!.id,
      idDqrNiveau: f.dqrNiveau ? k.dqrNiveaus.get(f.dqrNiveau) ?? null : null,
      berufsebene1: f.ebene1,
      berufsebene2: f.ebene2,
      berufsebene3: f.ebene3,
      sortierung: ganzzahl(w.sortierung, 32000),
      istSichtbar: jaNein(w.sichtbar, true),
    }
  },
}

// ── Konfessionen ─────────────────────────────────────────────────────────────

function religion(w: KatalogWerte, k: KatalogKontext): CoreTypeEintrag | undefined {
  return k.religionen.get(t(w.kuerzel).toUpperCase())
}

const RELIGIONEN: KatalogDefinition<ReligionDetails> = {
  art: 'religionen',
  titel: 'Konfessionen',
  mehrzahl: 'Konfessionen',
  spalten: [
    { feld: 'kuerzel', titel: 'Statistik-Kürzel', aliase: ['kuerzelstatistik', 'statistikkuerzel', 'statistikkrz', 'konfession', 'religion'], pflicht: true, breite: 150 },
    { feld: 'bezeichnung', titel: 'Bezeichnung', maxLaenge: 30, tooltip: 'Leer = Bezeichnung aus dem Landeskatalog' },
    { feld: 'bezeichnungZeugnis', titel: 'Zeugnisbezeichnung', aliase: ['zeugnisbezeichnung', 'zeugnis'], maxLaenge: 50 },
    SORTIERUNG,
    SICHTBAR,
  ],
  vorhandenSpalten: [
    { titel: 'ID', wert: e => e.id, breite: 80 },
    { titel: 'Statistik-Kürzel', wert: (e, k) => k.religionenById.get(e.idReligion ?? -1)?.kuerzel ?? '', breite: 150 },
    { titel: 'Bezeichnung', wert: e => e.bezeichnung },
    { titel: 'Zeugnisbezeichnung', wert: e => e.bezeichnungZeugnis },
    vorhandenSortierung,
    vorhandenSichtbar,
  ],
  hinweis: 'Statistik-Kürzel aus dem Landeskatalog: AR, ER, HR, IR, KR, ME, OH, OR, SO, XO oder XR. '
    + 'Ohne Bezeichnung wird die des Landeskatalogs übernommen (höchstens 30 Zeichen). Die Bezeichnung darf in der Datenbank nur einmal vorkommen.',
  zeilenSchluessel: (w, k) => klein(t(w.bezeichnung) || religion(w, k)?.text),
  eintragSchluessel: e => klein(e.bezeichnung),
  doppeltMeldung: 'Bezeichnung kommt in der Datei mehrfach vor',
  vorhandenMeldung: 'Konfession mit dieser Bezeichnung ist bereits vorhanden',
  pruefe(w, k) {
    const r = religion(w, k)
    if (t(w.kuerzel) && !r) return [`Statistik-Kürzel „${t(w.kuerzel)}“ steht nicht im Landeskatalog`]
    if (r && !t(w.bezeichnung) && r.text.length > 30) return [`Bezeichnung „${r.text}“ aus dem Landeskatalog ist zu lang, bitte kürzer angeben`]
    return []
  },
  payload: (w, k) => ({
    bezeichnung: t(w.bezeichnung) || religion(w, k)!.text,
    bezeichnungZeugnis: leerAlsNull(w.bezeichnungZeugnis),
    idReligion: religion(w, k)!.id,
    sortierung: ganzzahl(w.sortierung, 32000),
    istSichtbar: jaNein(w.sichtbar, true),
  }),
}

// ── Haltestellen ─────────────────────────────────────────────────────────────

const HALTESTELLEN: KatalogDefinition<HaltestelleDetails> = {
  art: 'haltestellen',
  titel: 'Haltestellen',
  mehrzahl: 'Haltestellen',
  spalten: [
    { feld: 'bezeichnung', titel: 'Bezeichnung', aliase: ['haltestelle', 'name'], pflicht: true, maxLaenge: 30 },
    { feld: 'entfernung', titel: 'Entfernung (km)', aliase: ['entfernungschule', 'km'], typ: 'zahl', breite: 150 },
    SORTIERUNG,
    SICHTBAR,
  ],
  vorhandenSpalten: [
    { titel: 'ID', wert: e => e.id, breite: 80 },
    { titel: 'Bezeichnung', wert: e => e.bezeichnung },
    { titel: 'Entfernung (km)', wert: e => e.entfernungSchule, breite: 150 },
    vorhandenSortierung,
    vorhandenSichtbar,
  ],
  hinweis: 'Bezeichnung der Haltestelle (höchstens 30 Zeichen), optional die Entfernung zur Schule in Kilometern. '
    + 'Die Bezeichnung darf in der Datenbank nur einmal vorkommen.',
  zeilenSchluessel: w => klein(w.bezeichnung),
  eintragSchluessel: e => klein(e.bezeichnung),
  doppeltMeldung: 'Bezeichnung kommt in der Datei mehrfach vor',
  vorhandenMeldung: 'Haltestelle ist bereits vorhanden',
  pruefe: () => [],
  payload: w => ({
    bezeichnung: t(w.bezeichnung),
    entfernungSchule: dezimalzahl(w.entfernung),
    sortierung: ganzzahl(w.sortierung, 32000),
    istSichtbar: jaNein(w.sichtbar, true),
  }),
}

// ── Kataloge mit Bezeichnung ─────────────────────────────────────────────────

/**
 * Katalog, dessen Einträge nur Bezeichnung (höchstens 30 Zeichen, in der Datenbank eindeutig),
 * Sortierung und Sichtbarkeit haben.
 */
function bezeichnungsKatalog(angaben: {
  art: KatalogArt
  titel: string
  /** Einzahl für Meldungen, z. B. „Telefonart“ */
  einzahl: string
  aliase: string[]
  beispiele: string
  zusatz?: Record<string, unknown>
}): KatalogDefinition<BezeichnungDetails> {
  return {
    art: angaben.art,
    titel: angaben.titel,
    mehrzahl: angaben.titel,
    spalten: [
      { feld: 'bezeichnung', titel: 'Bezeichnung', aliase: [...angaben.aliase, 'name'], pflicht: true, maxLaenge: 30 },
      SORTIERUNG,
      SICHTBAR,
    ],
    vorhandenSpalten: [
      { titel: 'ID', wert: e => e.id, breite: 80 },
      { titel: 'Bezeichnung', wert: e => e.bezeichnung },
      vorhandenSortierung,
      vorhandenSichtbar,
    ],
    hinweis: `Bezeichnung der ${angaben.einzahl} (höchstens 30 Zeichen), z. B. ${angaben.beispiele}. `
      + 'Die Bezeichnung darf in der Datenbank nur einmal vorkommen.',
    zeilenSchluessel: w => klein(w.bezeichnung),
    eintragSchluessel: e => klein(e.bezeichnung),
    doppeltMeldung: 'Bezeichnung kommt in der Datei mehrfach vor',
    vorhandenMeldung: `${angaben.einzahl} ist bereits vorhanden`,
    pruefe: () => [],
    payload: w => ({
      bezeichnung: t(w.bezeichnung),
      sortierung: ganzzahl(w.sortierung, 32000),
      istSichtbar: jaNein(w.sichtbar, true),
      ...angaben.zusatz,
    }),
  }
}

const FAHRSCHUELERARTEN = bezeichnungsKatalog({
  art: 'fahrschuelerarten',
  titel: 'Fahrschülerarten',
  einzahl: 'Fahrschülerart',
  aliase: ['fahrschuelerart', 'fahrschueler'],
  beispiele: 'Bus, Bahn oder Schülerspezialverkehr',
  zusatz: { istAenderbar: true },
})

const ERZIEHERARTEN = bezeichnungsKatalog({
  art: 'erzieherarten',
  titel: 'Erzieherarten',
  einzahl: 'Erzieherart',
  aliase: ['erzieherart', 'art'],
  beispiele: 'Eltern, Mutter, Vater, Pflegeeltern oder Vormund',
})

const TELEFONARTEN = bezeichnungsKatalog({
  art: 'telefonarten',
  titel: 'Telefonarten',
  einzahl: 'Telefonart',
  aliase: ['telefonart', 'art'],
  beispiele: 'Eltern, Mutter mobil, Vater dienstlich oder Notfall',
})

const ENTLASSGRUENDE = bezeichnungsKatalog({
  art: 'entlassgruende',
  titel: 'Entlassgründe',
  einzahl: 'Entlassgrund',
  aliase: ['entlassgrund', 'grund'],
  beispiele: 'Schulwechsel, Umzug, Ende der Schulpflicht oder Abschluss',
})

// ── Kindergärten ─────────────────────────────────────────────────────────────

const KINDERGAERTEN: KatalogDefinition<KindergartenDetails> = {
  art: 'kindergaerten',
  titel: 'Kindergärten',
  mehrzahl: 'Kindergärten',
  spalten: [
    { feld: 'bezeichnung', titel: 'Bezeichnung', aliase: ['kindergarten', 'name'], pflicht: true, maxLaenge: 100, breite: 260 },
    { feld: 'strassenname', titel: 'Straße', aliase: ['strasse'], maxLaenge: 55, breite: 180 },
    { feld: 'hausNr', titel: 'Hausnr.', aliase: ['hausnummer'], maxLaenge: 10, breite: 100 },
    { feld: 'hausNrZusatz', titel: 'Zusatz', aliase: ['zusatzhausnummer', 'hausnummerzusatz'], maxLaenge: 30, breite: 90 },
    { feld: 'plz', titel: 'PLZ', aliase: ['postleitzahl'], maxLaenge: 10, breite: 90 },
    { feld: 'ort', titel: 'Ort', maxLaenge: 30, breite: 150 },
    { feld: 'tel', titel: 'Telefon', aliase: ['telefon'], maxLaenge: 20, breite: 140 },
    { feld: 'email', titel: 'E-Mail', aliase: ['mail'], maxLaenge: 40, breite: 200 },
    { feld: 'bemerkung', titel: 'Bemerkung', maxLaenge: 50, breite: 200 },
    SORTIERUNG,
    SICHTBAR,
  ],
  vorhandenSpalten: [
    { titel: 'ID', wert: e => e.id, breite: 80 },
    { titel: 'Bezeichnung', wert: e => e.bezeichnung },
    { titel: 'Straße', wert: e => [e.strassenname, e.hausNr, e.hausNrZusatz].filter(Boolean).join(' '), breite: 200 },
    { titel: 'Ort', wert: e => [e.plz, e.ort].filter(Boolean).join(' '), breite: 180 },
    { titel: 'Telefon', wert: e => e.tel, breite: 140 },
    vorhandenSichtbar,
  ],
  hinweis: 'Bezeichnung des Kindergartens (höchstens 100 Zeichen), optional mit Anschrift, Telefon, E-Mail und Bemerkung. '
    + 'Die Bezeichnung darf in der Datenbank nur einmal vorkommen.',
  zeilenSchluessel: w => klein(w.bezeichnung),
  eintragSchluessel: e => klein(e.bezeichnung),
  doppeltMeldung: 'Bezeichnung kommt in der Datei mehrfach vor',
  vorhandenMeldung: 'Kindergarten ist bereits vorhanden',
  pruefe: () => [],
  payload: w => ({
    bezeichnung: t(w.bezeichnung),
    strassenname: leerAlsNull(w.strassenname),
    hausNr: leerAlsNull(w.hausNr),
    hausNrZusatz: leerAlsNull(w.hausNrZusatz),
    plz: leerAlsNull(w.plz),
    ort: leerAlsNull(w.ort),
    tel: leerAlsNull(w.tel),
    email: leerAlsNull(w.email),
    bemerkung: leerAlsNull(w.bemerkung),
    sortierung: ganzzahl(w.sortierung, 32000),
    istSichtbar: jaNein(w.sichtbar, true),
  }),
}

// ── Schulen ──────────────────────────────────────────────────────────────────

/** Schulform passend zur Schulnummer: 1… Schulen in NRW, 9… sonstige Schulen (Herkunftsschulform) */
function schulform(w: KatalogWerte, k: KatalogKontext): CoreTypeEintrag | undefined {
  const sf = t(w.schulform).toUpperCase()
  if (!sf) return undefined
  return t(w.schulnummer).startsWith('9') ? k.herkunftSchulformen.get(sf) : k.schulformen.get(sf)
}

const SCHULEN: KatalogDefinition<SchuleDetails> = {
  art: 'schulen',
  titel: 'Schulen',
  mehrzahl: 'Schulen',
  spalten: [
    { feld: 'schulnummer', titel: 'Schulnummer', aliase: ['schulnr', 'schulnummerstatistik', 'schulnrsim'], pflicht: true, breite: 130 },
    { feld: 'kuerzel', titel: 'Kürzel', maxLaenge: 10, breite: 100 },
    { feld: 'kurzbezeichnung', titel: 'Kurzbezeichnung', aliase: ['kurzbez'], maxLaenge: 40, breite: 180, tooltip: 'Leer = Name, wenn er höchstens 40 Zeichen hat' },
    { feld: 'name', titel: 'Name', aliase: ['schulname', 'bezeichnung'], pflicht: true, inDateiOptional: true, maxLaenge: 120, breite: 260 },
    { feld: 'schulform', titel: 'Schulform', aliase: ['schulformkuerzel'], breite: 110 },
    { feld: 'strassenname', titel: 'Straße', aliase: ['strasse'], maxLaenge: 55, breite: 180 },
    { feld: 'hausnummer', titel: 'Hausnr.', aliase: ['hausnr'], maxLaenge: 10, breite: 100 },
    { feld: 'zusatzHausnummer', titel: 'Zusatz', aliase: ['hausnrzusatz', 'hausnummerzusatz'], maxLaenge: 30, breite: 90 },
    { feld: 'plz', titel: 'PLZ', aliase: ['postleitzahl'], maxLaenge: 10, breite: 90 },
    { feld: 'ort', titel: 'Ort', maxLaenge: 50, breite: 150 },
    { feld: 'telefon', titel: 'Telefon', maxLaenge: 20, breite: 140 },
    { feld: 'fax', titel: 'Fax', maxLaenge: 20, breite: 140 },
    { feld: 'email', titel: 'E-Mail', aliase: ['mail'], maxLaenge: 40, breite: 200 },
    { feld: 'schulleiter', titel: 'Schulleitung', aliase: ['schulleitung'], maxLaenge: 40, breite: 180 },
    SORTIERUNG,
    SICHTBAR,
  ],
  vorhandenSpalten: [
    { titel: 'ID', wert: e => e.id, breite: 80 },
    { titel: 'Schulnummer', wert: e => e.schulnummerStatistik, breite: 130 },
    { titel: 'Kürzel', wert: e => e.kuerzel, breite: 100 },
    { titel: 'Kurzbezeichnung', wert: e => e.kurzbezeichnung, breite: 200 },
    { titel: 'Name', wert: e => e.name },
    {
      titel: 'Schulform',
      wert: (e, k) => ((e.schulnummerStatistik ?? '').startsWith('9') ? k.herkunftSchulformenById : k.schulformenById)
        .get(e.idSchulform ?? -1)?.kuerzel ?? '',
      breite: 110,
    },
    { titel: 'Ort', wert: e => [e.plz, e.ort].filter(Boolean).join(' '), breite: 180 },
  ],
  eindeutigeFelder: [{ feld: 'kuerzel', titel: 'Kürzel', wert: e => e.kuerzel }],
  hinweis: 'Sechsstellige Schulnummer: 1… für Schulen in NRW, 9… für sonstige Schulen. Leere Angaben zu Schulen aus der '
    + 'Landesschulliste werden beim Laden ergänzt, eine Datei mit Schulnummern genügt also. Die Kurzbezeichnung wird ohne Angabe aus dem Namen übernommen, '
    + 'die Schulform als Kürzel angegeben (z. B. GY, GE, BK). Schulen, deren Schulnummer schon in der Datenbank steht, werden nicht gesendet.',
  zeilenSchluessel: w => t(w.schulnummer),
  eintragSchluessel: e => (e.schulnummerStatistik ?? '').trim(),
  doppeltMeldung: 'Schulnummer kommt in der Datei mehrfach vor',
  vorhandenMeldung: 'Schule mit dieser Schulnummer ist bereits vorhanden',
  pruefe(w, k) {
    const fehler: string[] = []
    const nr = t(w.schulnummer)
    if (nr && !/^[19]\d{5}$/.test(nr)) fehler.push('Schulnummer muss sechsstellig sein und mit 1 oder 9 beginnen')
    if (!t(w.kurzbezeichnung) && t(w.name).length > 40) fehler.push('Kurzbezeichnung fehlt (der Name ist dafür länger als 40 Zeichen)')
    if (t(w.schulform) && !schulform(w, k)) fehler.push(`Schulform „${t(w.schulform)}“ steht nicht im Landeskatalog`)
    if (/\s/.test(t(w.kuerzel))) fehler.push('Kürzel darf keine Leerzeichen enthalten')
    return fehler
  },
  payload: (w, k) => ({
    schulnummerStatistik: t(w.schulnummer),
    kuerzel: leerAlsNull(w.kuerzel),
    kurzbezeichnung: t(w.kurzbezeichnung) || t(w.name),
    name: t(w.name),
    idSchulform: schulform(w, k)?.id ?? null,
    strassenname: leerAlsNull(w.strassenname),
    hausnummer: leerAlsNull(w.hausnummer),
    zusatzHausnummer: leerAlsNull(w.zusatzHausnummer),
    plz: leerAlsNull(w.plz),
    ort: leerAlsNull(w.ort),
    telefon: leerAlsNull(w.telefon),
    fax: leerAlsNull(w.fax),
    email: leerAlsNull(w.email),
    schulleiter: leerAlsNull(w.schulleiter),
    sortierung: ganzzahl(w.sortierung, 32000),
    istSichtbar: jaNein(w.sichtbar, true),
  }),
}

// ── Teilstandorte ────────────────────────────────────────────────────────────

/** Adressmerkmale, die der SVWS-Client für Teilstandorte anbietet */
export const ADRESSMERKMALE = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

const TEILSTANDORTE: KatalogDefinition<TeilstandortDetails> = {
  art: 'teilstandorte',
  titel: 'Teilstandorte',
  mehrzahl: 'Teilstandorte',
  spalten: [
    { feld: 'adrMerkmal', titel: 'Merkmal', aliase: ['adressmerkmal', 'merkmal', 'teilstandort'], pflicht: true, breite: 110, tooltip: 'Adressmerkmal A bis H' },
    { feld: 'kuerzel', titel: 'Kürzel', maxLaenge: 30, breite: 130 },
    { feld: 'strassenname', titel: 'Straße', aliase: ['strasse'], maxLaenge: 55, breite: 200 },
    { feld: 'hausNr', titel: 'Hausnr.', aliase: ['hausnummer'], maxLaenge: 10, breite: 100 },
    { feld: 'hausNrZusatz', titel: 'Zusatz', aliase: ['zusatzhausnummer', 'hausnummerzusatz'], maxLaenge: 30, breite: 90 },
    { feld: 'plz', titel: 'PLZ', aliase: ['postleitzahl'], maxLaenge: 10, breite: 90 },
    { feld: 'ort', titel: 'Ort', maxLaenge: 50, breite: 160 },
    { feld: 'bemerkung', titel: 'Bemerkung', maxLaenge: 50 },
  ],
  vorhandenSpalten: [
    { titel: 'Merkmal', wert: e => e.adrMerkmal, breite: 110 },
    { titel: 'Kürzel', wert: e => e.kuerzel, breite: 130 },
    { titel: 'Straße', wert: e => [e.strassenname, e.hausNr, e.hausNrZusatz].filter(Boolean).join(' ') },
    { titel: 'Ort', wert: e => [e.plz, e.ort].filter(Boolean).join(' '), breite: 200 },
    { titel: 'Bemerkung', wert: e => e.bemerkung },
  ],
  hinweis: 'Adressmerkmal A bis H, je Teilstandort ein anderes; über das Merkmal ordnen Klassen sich einem Teilstandort zu. '
    + '„Aus Schuldatei“ übernimmt die Standorte der eigenen Schulnummer aus der Schuldatei des Landes. '
    + 'Teilstandorte, deren Merkmal schon in der Datenbank steht, werden nicht gesendet.',
  zeilenSchluessel: w => t(w.adrMerkmal).toUpperCase(),
  eintragSchluessel: e => t(e.adrMerkmal).toUpperCase(),
  doppeltMeldung: 'Merkmal kommt in der Datei mehrfach vor',
  vorhandenMeldung: 'Teilstandort mit diesem Merkmal ist bereits vorhanden',
  pruefe(w) {
    const m = t(w.adrMerkmal).toUpperCase()
    if (m && !ADRESSMERKMALE.includes(m)) return [`Merkmal „${t(w.adrMerkmal)}“: A bis H erwartet`]
    return []
  },
  payload: w => ({
    adrMerkmal: t(w.adrMerkmal).toUpperCase(),
    kuerzel: leerAlsNull(w.kuerzel),
    strassenname: leerAlsNull(w.strassenname),
    hausNr: leerAlsNull(w.hausNr),
    hausNrZusatz: leerAlsNull(w.hausNrZusatz),
    plz: leerAlsNull(w.plz),
    ort: leerAlsNull(w.ort),
    bemerkung: leerAlsNull(w.bemerkung),
  }),
}

/** Teilstandort aus der Schuldatei (GET /db/{schema}/schuldatei/teilstandorte/{schulnummer}/{idSchuljahresabschnitt}) */
export interface SchuldateiTeilstandort {
  id: number
  schulnummer: string
  liegenschaft: number | null
  istHauptstandort: boolean
  /** Straße mit Hausnummer */
  strasse: string
  postleitzahl: string
  ort: string
}

/** Vergleichsschlüssel einer Anschrift, unabhängig von Schreibweise und Leerzeichen */
export function anschriftSchluessel(strasse: string, hausNr: string, zusatz: string, plz: string): string {
  return [strasse.replace(/str(\.|a(ss|ß)e)\s*$/i, 'str'), hausNr, zusatz, plz].join('|').toLowerCase().replace(/\s+/g, '')
}

/**
 * Importwerte für Teilstandorte der Schuldatei, die noch nicht in der Datenbank oder der Tabelle stehen.
 * Der Hauptstandort zuerst, dann nach Liegenschaft; jeder bekommt das erste freie Adressmerkmal.
 * Liefert auch die Anzahl der Standorte, für die kein Merkmal mehr frei war.
 */
export function teilstandorteAusSchuldatei(
  liste: SchuldateiTeilstandort[],
  belegteMerkmale: Set<string>,
  bekannteAnschriften: Set<string>,
): { werte: KatalogWerte[]; ohneMerkmal: number } {
  const frei = ADRESSMERKMALE.filter(m => !belegteMerkmale.has(m))
  const sortiert = [...liste].sort((a, b) => Number(b.istHauptstandort) - Number(a.istHauptstandort) || (a.liegenschaft ?? 0) - (b.liegenschaft ?? 0))
  const werte: KatalogWerte[] = []
  let ohneMerkmal = 0
  for (const ts of sortiert) {
    const { strassenname, hausnummer, zusatzHausnummer } = teileStrasse(ts.strasse ?? '')
    const schluessel = anschriftSchluessel(strassenname, hausnummer, zusatzHausnummer, t(ts.postleitzahl))
    if (bekannteAnschriften.has(schluessel)) continue
    bekannteAnschriften.add(schluessel)
    const merkmal = frei.shift()
    if (!merkmal) { ohneMerkmal++; continue }
    werte.push({
      adrMerkmal: merkmal,
      kuerzel: '',
      strassenname,
      hausNr: hausnummer,
      hausNrZusatz: zusatzHausnummer,
      plz: t(ts.postleitzahl),
      ort: t(ts.ort),
      bemerkung: ts.istHauptstandort ? 'Hauptstandort' : (ts.liegenschaft ? `Liegenschaft ${ts.liegenschaft}` : ''),
    })
  }
  return { werte, ohneMerkmal }
}

export const KATALOG_DEFINITIONEN: { [A in KatalogArt]: KatalogDefinition<KatalogEintraege[A]> } = {
  foerderschwerpunkte: FOERDERSCHWERPUNKTE,
  fachklassen: FACHKLASSEN,
  religionen: RELIGIONEN,
  erzieherarten: ERZIEHERARTEN,
  telefonarten: TELEFONARTEN,
  haltestellen: HALTESTELLEN,
  fahrschuelerarten: FAHRSCHUELERARTEN,
  entlassgruende: ENTLASSGRUENDE,
  kindergaerten: KINDERGAERTEN,
  schulen: SCHULEN,
  teilstandorte: TEILSTANDORTE,
}

// ── Landesschulliste ─────────────────────────────────────────────────────────

/** Eintrag der Landesschulliste (GET /db/{schema}/schule/allgemein/schulen, SchulenKatalogEintrag) */
export interface LandesschulEintrag {
  SchulNr: string
  ABez1?: string | null
  ABez2?: string | null
  ABez3?: string | null
  KurzBez?: string | null
  /** Schlüssel der Schulform, z. B. „25“ */
  SF?: string | null
  Strasse?: string | null
  PLZ?: string | null
  Ort?: string | null
  TelVorw?: string | null
  Telefon?: string | null
  FaxVorw?: string | null
  Fax?: string | null
  Email?: string | null
}

export function landesschulName(sk: LandesschulEintrag): string {
  return [sk.ABez1, sk.ABez2, sk.ABez3].map(b => t(b)).filter(Boolean).join(' ')
}

/** Teilt „Straße des 17. Juni 5a“ in Straße, Hausnummer und Zusatz */
export function teileStrasse(strasse: string): { strassenname: string; hausnummer: string; zusatzHausnummer: string } {
  const m = strasse.trim().match(/^(.*\D)\s+(\d+)\s*(.*)$/)
  if (!m) return { strassenname: strasse.trim(), hausnummer: '', zusatzHausnummer: '' }
  return { strassenname: m[1].trim(), hausnummer: m[2], zusatzHausnummer: m[3].trim() }
}

/** Rufnummer mit Vorwahl; die Landesschulliste führt beides getrennt */
function rufnummer(vorwahl: string | null | undefined, nummer: string | null | undefined): string {
  return t(nummer) ? [t(vorwahl), t(nummer)].filter(Boolean).join(' ') : ''
}

/**
 * Werte einer Importzeile im Reiter „Schulen“ aus der Landesschulliste. Die Liste führt den
 * Schlüssel der Schulform (z. B. „20“); mit Kontext wird daraus das Kürzel (z. B. „GY“).
 */
export function landesschulWerte(sk: LandesschulEintrag, k?: KatalogKontext | null): KatalogWerte {
  return {
    schulnummer: t(sk.SchulNr),
    kurzbezeichnung: t(sk.KurzBez),
    name: landesschulName(sk),
    schulform: k?.schulformen.get(t(sk.SF).toUpperCase())?.kuerzel ?? t(sk.SF),
    ...teileStrasse(sk.Strasse ?? ''),
    plz: t(sk.PLZ),
    ort: t(sk.Ort),
    telefon: rufnummer(sk.TelVorw, sk.Telefon),
    fax: rufnummer(sk.FaxVorw, sk.Fax),
    email: t(sk.Email),
  }
}

/**
 * Füllt leere Felder einer Zeile aus der Landesschulliste. Die Anschrift wird nur übernommen,
 * wenn in der Zeile weder Straße noch Hausnummer stehen, damit keine Teile gemischt werden.
 * Liefert null, wenn nichts zu ergänzen war.
 */
export function ergaenzeAusLandesliste(werte: KatalogWerte, sk: LandesschulEintrag, k?: KatalogKontext | null): KatalogWerte | null {
  const quelle = landesschulWerte(sk, k)
  const anschrift = ['strassenname', 'hausnummer', 'zusatzHausnummer']
  const mitAnschrift = !t(werte.strassenname) && !t(werte.hausnummer)
  const ergaenzt = { ...werte }
  let geaendert = false
  for (const [feld, wert] of Object.entries(quelle)) {
    if (!wert || t(werte[feld])) continue
    if (anschrift.includes(feld) && !mitAnschrift) continue
    ergaenzt[feld] = wert
    geaendert = true
  }
  return geaendert ? ergaenzt : null
}
