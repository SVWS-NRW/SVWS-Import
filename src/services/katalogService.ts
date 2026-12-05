import { getApiClient, getRootClient } from './apiClient'
import type { ImportKataloge, OrtKatalogEintrag, ReligionKatalogEintrag } from '@/models/ImportSchema'
import type { JahrgangAsdKataloge } from '@/models/Jahrgaenge'
import type { HerkunftKataloge, HerkunftKatalogEintrag } from '@/models/Herkunft'
import type { SprachKataloge, SprachEintrag } from '@/models/SchuelerSprache'
import type { KAoAKataloge, KAoAEintrag } from '@/models/SchuelerKAoA'
import type { SchulMerkmalKatalog, SchulMerkmalKataloge } from '@/models/SchulStammdatenImport'
import { fachklasseSchluessel, type KatalogKontext, type CoreTypeEintrag, type GliederungEintrag, type FachklasseKatalogEintrag } from '@/models/WeitereKataloge'

// ── allinone.json types ──────────────────────────────────────────────────────

interface AllinoneHistorie {
  id: number
  schluessel: string
  kuerzel: string
  text: string
  gueltigVon: number | null
  gueltigBis: number | null
  iso3?: string
  codeDEStatis?: string
  bezeichnung?: string
  staatsangehoerigkeit?: string
}

interface KursartHistorie {
  id: number
  kuerzel: string
  schluessel: string
  text: string
  gueltigVon: number | null
  gueltigBis: number | null
  zulaessig: { schulform: string; gliederung: string | null }[]
  erlaubtGOSt?: boolean
}

interface KursartEintrag {
  bezeichner: string
  idStatistik: string
  historie: KursartHistorie[]
}

interface AllinoneEintrag {
  bezeichner: string
  idStatistik: string
  historie: AllinoneHistorie[]
}

interface AllinoneKatalog {
  version: number
  daten: AllinoneEintrag[]
}

interface AllinoneResponse {
  Nationalitaeten?: AllinoneKatalog
  Religion?: AllinoneKatalog
  Verkehrssprache?: AllinoneKatalog
  [key: string]: AllinoneKatalog | undefined
}

function currentHistorie(entry: AllinoneEintrag): AllinoneHistorie | undefined {
  return entry.historie.find(h => h.gueltigBis === null) ?? entry.historie[entry.historie.length - 1]
}

async function fetchAllInOne(): Promise<AllinoneResponse> {
  const resp = await getRootClient().get<AllinoneResponse>('/types/allinone.json')
  return resp.data
}

// ── Nationalitaeten ──────────────────────────────────────────────────────────

// Gibt die numerische Katalog-ID zurück (für idStaatsangehoerigkeit, idGeburtsland usw.)
function parseNationalitaetenById(katalog: AllinoneKatalog): Map<string, number> {
  const map = new Map<string, number>()
  for (const entry of katalog.daten) {
    const h = currentHistorie(entry)
    if (!h?.id) continue
    if (h.schluessel) map.set(h.schluessel, h.id)
    if (h.codeDEStatis) map.set(h.codeDEStatis, h.id)
    if (h.iso3) {
      map.set(h.iso3, h.id)
      map.set(h.iso3.toLowerCase(), h.id)
    }
    if (h.kuerzel) {
      map.set(h.kuerzel, h.id)
      map.set(h.kuerzel.toLowerCase(), h.id)
    }
    if (h.text) map.set(h.text.trim().toLowerCase(), h.id)
    // Ländername ("Deutschland") und Adjektiv ("deutsch") als Freitext-Lookup
    if (h.bezeichnung) map.set(h.bezeichnung.trim().toLowerCase(), h.id)
    if (h.staatsangehoerigkeit) map.set(h.staatsangehoerigkeit.trim().toLowerCase(), h.id)
  }
  return map
}

/** Katalog-ID → ISO-3-Code (z. B. DEU), für den Export; vom Erzieher-Import wieder lesbar */
export async function fetchNationalitaetenIso3ById(): Promise<Map<number, string>> {
  const map = new Map<number, string>()
  const katalog = (await fetchAllInOne()).Nationalitaeten
  for (const entry of katalog?.daten ?? []) {
    const h = currentHistorie(entry)
    const code = h?.iso3 || h?.codeDEStatis || h?.schluessel
    if (h?.id && code) map.set(h.id, code)
  }
  return map
}

export function resolveNationalitaetId(
  nationalitaetenById: Map<string, number> | undefined,
  raw: string,
): number | null {
  if (!raw || !nationalitaetenById) return null
  const trimmed = raw.trim()
  return nationalitaetenById.get(trimmed)
    ?? nationalitaetenById.get(trimmed.toLowerCase())
    ?? null
}

// ── Zeugnisdruck ─────────────────────────────────────────────────────────────

export interface ZeugnisAsdKataloge {
  /** Notenkürzel → Klartext und Punkte */
  noten: Map<string, { text: string; punkte: number | null }>
  /** Katalog-ID → Staatsangehörigkeit als Adjektiv (z. B. „deutsch“) */
  staatsangehoerigkeiten: Map<number, string>
  /** Statistik-Schlüssel → Bezeichnung des Förderschwerpunkts */
  foerderschwerpunkte: Map<string, string>
  /** Katalog-ID → Bezeichnung der Klassenart */
  klassenarten: Map<number, string>
}

export async function fetchZeugnisAsdKataloge(schuljahr: number): Promise<ZeugnisAsdKataloge> {
  type Historie = AllinoneHistorie & { textZeugnis?: string; notenpunkte?: number | null }
  const allinone = await fetchAllInOne()
  const eintraege = (name: string): Historie[][] =>
    (allinone[name]?.daten ?? []).map(e => e.historie as Historie[])
  /** Der im Schuljahr gültige Stand eines Eintrags, sonst der letzte */
  const gueltig = (historie: Historie[]): Historie | undefined =>
    historie.find(h => (h.gueltigVon ?? 0) <= schuljahr && (h.gueltigBis ?? 9999) >= schuljahr)
    ?? historie[historie.length - 1]
  const aktuelle = (name: string): Historie[] =>
    eintraege(name).map(gueltig).filter((h): h is Historie => !!h)

  return {
    noten: new Map(aktuelle('Note').map(h =>
      [h.kuerzel, { text: h.textZeugnis ?? h.text, punkte: h.notenpunkte ?? null }])),
    staatsangehoerigkeiten: new Map(aktuelle('Nationalitaeten').map(h => [h.id, h.staatsangehoerigkeit ?? h.text])),
    foerderschwerpunkte: new Map(aktuelle('Foerderschwerpunkt').map(h => [h.schluessel, h.text])),
    // Lernabschnitte können auf jeden Stand eines Eintrags verweisen
    klassenarten: new Map(eintraege('Klassenart').flat().map(h => [h.id, h.text])),
  }
}

// ── Religionen ────────────────────────────────────────────────────────────────

/**
 * Bekannte Textvarianten aus Schild-NRW → Katalog-Kürzel.
 * Deckt Schreibweisen, Kurzformen und häufige Tippfehler ab.
 */
const RELIGION_ALIAS: Record<string, string> = {
  // katholisch
  'römisch-katholisch': 'KR', 'roemisch-katholisch': 'KR', 'katholisch': 'KR', 'kath': 'KR', 'kath.': 'KR', 'rk': 'KR',
  // evangelisch
  'evangelisch': 'ER', 'evangelisch freikirchlich': 'ER', 'ev': 'ER', 'ev.': 'ER', 'evang': 'ER',
  // evangelisch freikirchlich (Schild-NRW-Kürzel)
  'ev.frk.': 'ER', 'evfrk': 'ER',
  // islamisch / muslimisch
  'islamisch': 'IR', 'isl.': 'IR', 'muslimisch': 'IR', 'muslim': 'IR', 'islam': 'IR',
  // ohne Bekenntnis
  'ohne bekenntnis': 'OH', 'ohne b.': 'OH', 'ohne': 'OH', 'konfessionslos': 'OH', 'atheistisch': 'OH',
  // alevitisch
  'alevitisch': 'AR', 'aleviten': 'AR',
  // jüdisch
  'jüdisch': 'HR', 'juedisch': 'HR', 'jüd': 'HR',
  // griechisch-orthodox
  'griechisch-orthodox': 'OR', 'griechisch orthodox': 'OR', 'gr.orth.': 'OR',
  // syrisch-orthodox (inkl. Tippfehler)
  'syrisch-orthodox': 'SO', 'syrisch orthodox': 'SO', 'syrisch-orthdox': 'SO',
  // sonstige orthodoxe
  'orthodox': 'XO', 'russisch-orthodox': 'XO', 'serbisch-orthodox': 'XO',
  'christlich-orthodox': 'XO', 'bulgarisch-orthodox': 'XO', 'rumänisch-orthodox': 'XO',
  'sonst.orth.': 'XO',
  // andere Religionen (inkl. Schild-NRW-Kürzel)
  'andere religionen': 'XR', 'and.': 'XR', 'sonstige': 'XR',
  'hinduistisch': 'XR', 'buddhistisch': 'XR', 'buddhis.': 'XR', 'buddhist': 'XR', 'sikh': 'XR',
  'zeug.jeh.': 'XR', 'zeugen jehovas': 'XR',
}

/** Eintrag aus /schule/religionen — seit SVWS 1.5 ohne kuerzel, stattdessen idReligion (Statistik-Katalog) */
interface ReligionApiEintrag {
  id: number
  bezeichnung: string | null
  idReligion?: number | null
  kuerzel?: string | null
}

async function fetchReligionenRaw(): Promise<ReligionApiEintrag[]> {
  // Eigener Endpunkt nötig: allinone.json liefert Typ-Katalog-IDs (1000, 2000…),
  // der Server erwartet aber die echten DB-IDs als Fremdschlüssel.
  const resp = await getApiClient().get<ReligionApiEintrag[]>('/schule/religionen')
  return resp.data
}

/**
 * Ergänzt die Schul-Religionen um das Statistik-Kürzel (KR, ER, …),
 * indem idReligion gegen den Religion-Katalog aus allinone.json aufgelöst wird.
 */
function withReligionKuerzel(
  entries: ReligionApiEintrag[],
  katalog: AllinoneKatalog | undefined,
): ReligionKatalogEintrag[] {
  const kuerzelById = new Map<number, string>()
  for (const entry of katalog?.daten ?? []) {
    for (const h of entry.historie) {
      if (h.id && h.kuerzel) kuerzelById.set(h.id, h.kuerzel)
    }
  }
  return entries.map(e => ({
    id: e.id,
    bezeichnung: e.bezeichnung,
    // Fallback auf kuerzel für ältere Server-Versionen
    kuerzel: (e.idReligion != null ? kuerzelById.get(e.idReligion) : undefined) ?? e.kuerzel ?? null,
  }))
}

export async function fetchSchulReligionen(): Promise<ReligionKatalogEintrag[]> {
  const [entries, allinone] = await Promise.all([fetchReligionenRaw(), fetchAllInOne()])
  return withReligionKuerzel(entries, allinone.Religion)
}

function buildReligionMap(entries: ReligionKatalogEintrag[]): Map<string, ReligionKatalogEintrag> {
  const map = new Map<string, ReligionKatalogEintrag>()
  for (const entry of entries) {
    // Einträge ohne Kürzel trotzdem aufnehmen, damit der Bezeichnungs-Match (Stufe 2) sie findet
    const key = entry.kuerzel ? entry.kuerzel.toUpperCase() : `#${entry.id}`
    if (!map.has(key)) map.set(key, entry)
  }
  return map
}

/**
 * Dreistufiges Matching:
 * 1. Direktes Kürzel-Lookup (StatistikKrz aus Schild-NRW, zuverlässigster Weg)
 * 2. Normalisierter Bezeichnungs-Vergleich gegen Katalog-Einträge
 * 3. Alias-Tabelle für bekannte Varianten und Tippfehler
 */
export function resolveReligionId(
  religionen: Map<string, ReligionKatalogEintrag>,
  kuerzel: string,
  text: string,
): number | null {
  // Stufe 1: Kürzel-Match (Schild-NRW StatistikKrz Konfession)
  if (kuerzel) {
    const byKuerzel = religionen.get(kuerzel.trim().toUpperCase())
    if (byKuerzel) return byKuerzel.id
  }

  if (!text) return null
  const normalized = text.trim().toLowerCase()

  // Stufe 2: Bezeichnungs-Match gegen Katalog
  for (const entry of religionen.values()) {
    if (entry.bezeichnung?.toLowerCase() === normalized) return entry.id
  }

  // Stufe 3: Alias-Tabelle
  const aliasKuerzel = RELIGION_ALIAS[normalized]
  if (aliasKuerzel) {
    const byAlias = religionen.get(aliasKuerzel)
    if (byAlias) return byAlias.id
  }

  return null
}

// ── Verkehrssprachen ──────────────────────────────────────────────────────────

function parseVerkehrssprachenById(katalog: AllinoneKatalog): Map<string, number> {
  const map = new Map<string, number>()
  for (const entry of katalog.daten) {
    const h = currentHistorie(entry)
    if (!h?.id) continue
    if (h.text) map.set(h.text.trim().toLowerCase(), h.id)
    if (h.kuerzel) map.set(h.kuerzel.trim().toLowerCase(), h.id)
    // iso3 als zusätzlicher Lookup (3-Buchstaben-Code, z.B. "deu")
    if (h.iso3) map.set(h.iso3.trim().toLowerCase(), h.id)
  }
  return map
}

/**
 * Löst einen Freitext-Sprachname (z.B. "Polnisch") oder ein Kürzel/ISO-Code
 * gegen den Verkehrssprachen-Katalog auf und gibt die numerische Katalog-ID zurück.
 */
export function resolveVerkehrsspracheId(
  verkehrssprachenById: Map<string, number> | undefined,
  raw: string,
): number | null {
  if (!raw || !verkehrssprachenById) return null
  return verkehrssprachenById.get(raw.trim().toLowerCase()) ?? null
}

// ── Orte (separater Endpunkt — nicht in allinone.json) ───────────────────────

async function fetchOrte(): Promise<Map<string, OrtKatalogEintrag>> {
  const resp = await getApiClient().get<OrtKatalogEintrag[]>('/orte')
  const map = new Map<string, OrtKatalogEintrag>()
  for (const entry of resp.data) {
    if (entry.plz && entry.ortsname) {
      const key = `${entry.plz.trim()}|${entry.ortsname.trim().toLowerCase()}`
      map.set(key, entry)
    }
  }
  return map
}

export async function fetchOrteKatalog(): Promise<Map<string, OrtKatalogEintrag>> {
  return fetchOrte()
}

export function resolveWohnortId(
  orte: Map<string, OrtKatalogEintrag>,
  plz: string,
  ortsname: string,
): number | null {
  if (!plz && !ortsname) return null
  const key = `${plz.trim()}|${ortsname.trim().toLowerCase()}`
  return orte.get(key)?.id ?? null
}

// ── ASD-Jahrgänge + Schulgliederungen (für den Jahrgangsimport) ──────────────

let asdKatalogePromise: Promise<JahrgangAsdKataloge> | null = null

/** Kürzel → CoreType-ID für Jahrgaenge und Schulgliederung (jeweils aktueller Historien-Eintrag), gecacht */
export function fetchJahrgangAsdKataloge(): Promise<JahrgangAsdKataloge> {
  if (!asdKatalogePromise) {
    // Bei Fehler Cache verwerfen, damit der nächste Aufruf erneut lädt
    asdKatalogePromise = loadJahrgangAsdKataloge().catch((e) => { asdKatalogePromise = null; throw e })
  }
  return asdKatalogePromise
}

async function loadJahrgangAsdKataloge(): Promise<JahrgangAsdKataloge> {
  return jahrgangAsdKataloge(await fetchAllInOne())
}

function jahrgangAsdKataloge(data: AllinoneResponse): JahrgangAsdKataloge {
  const toMap = (katalog: AllinoneKatalog | undefined): Map<string, number> => {
    const map = new Map<string, number>()
    for (const entry of (katalog?.daten ?? [])) {
      const h = currentHistorie(entry)
      // id 0 ist gültig (z.B. Schulgliederung "***")
      if (h?.kuerzel && typeof h.id === 'number') map.set(h.kuerzel.trim(), h.id)
    }
    return map
  }
  const jahrgangKuerzelById = new Map<number, string>()
  for (const entry of (data['Jahrgaenge']?.daten ?? [])) {
    for (const h of entry.historie) {
      if (h.kuerzel && typeof h.id === 'number') jahrgangKuerzelById.set(h.id, h.kuerzel.trim())
    }
  }
  const jahrgangTextByKuerzel = new Map<string, string>()
  for (const entry of (data['Jahrgaenge']?.daten ?? [])) {
    const h = currentHistorie(entry)
    if (h?.kuerzel && h.text) jahrgangTextByKuerzel.set(h.kuerzel.trim(), h.text)
  }
  return {
    jahrgangTextByKuerzel,
    jahrgaenge: toMap(data['Jahrgaenge']),
    jahrgangKuerzelById,
    schulgliederungen: toMap(data['Schulgliederung']),
  }
}

// ── Historisierte ASD-Kataloge für Lernabschnittsdaten ───────────────────────

/** Kürzel (Großschreibung) → alle Historien-Einträge; die gültige ID hängt vom Schuljahr ab */
export type HistorisierterKatalog = Map<string, AllinoneHistorie[]>

export interface LernabschnittAsdKataloge {
  schulgliederungen: HistorisierterKatalog
  klassenarten: HistorisierterKatalog
  organisationsformenAllgemein: HistorisierterKatalog
  organisationsformenBK: HistorisierterKatalog
  organisationsformenWB: HistorisierterKatalog
}

function historisierterKatalog(katalog: AllinoneKatalog | undefined): HistorisierterKatalog {
  const map: HistorisierterKatalog = new Map()
  for (const entry of (katalog?.daten ?? [])) {
    for (const h of entry.historie) {
      if (!h.kuerzel || typeof h.id !== 'number') continue
      const key = h.kuerzel.trim().toUpperCase()
      map.set(key, [...(map.get(key) ?? []), h])
    }
  }
  return map
}

export async function fetchLernabschnittAsdKataloge(): Promise<LernabschnittAsdKataloge> {
  const data = await fetchAllInOne()
  const toMap = historisierterKatalog
  return {
    schulgliederungen:            toMap(data['Schulgliederung']),
    klassenarten:                 toMap(data['Klassenart']),
    organisationsformenAllgemein: toMap(data['AllgemeinbildendOrganisationsformen']),
    organisationsformenBK:        toMap(data['BerufskollegOrganisationsformen']),
    organisationsformenWB:        toMap(data['WeiterbildungskollegOrganisationsformen']),
  }
}

/** ID des im Schuljahr gültigen Eintrags zum Kürzel, sonst null (id 0 ist gültig, z. B. Gliederung „***“) */
export function resolveHistorisierteId(katalog: HistorisierterKatalog, kuerzel: string, schuljahr: number): number | null {
  const eintraege = katalog.get(kuerzel.trim().toUpperCase())
  const h = eintraege?.find(e => (e.gueltigVon ?? -Infinity) <= schuljahr && schuljahr <= (e.gueltigBis ?? Infinity))
  return h ? h.id : null
}

// ── Zu- und Abgangsgründe der Lehrkräfte ─────────────────────────────────────

/** Kürzel (lowercase) → Kürzel in der Schreibweise des Katalogs */
export interface LehrerGrundKataloge {
  zugangsgrund: Map<string, string>
  abgangsgrund: Map<string, string>
}

export async function fetchLehrerGrundKataloge(): Promise<LehrerGrundKataloge> {
  const data = await fetchAllInOne()
  const toMap = (name: string): Map<string, string> => {
    const katalog = data[name]
    if (!katalog) throw new Error(`Katalog „${name}“ fehlt in allinone.json`)
    return new Map(katalog.daten.flatMap(e => e.historie.map(h => [h.kuerzel.toLowerCase(), h.kuerzel] as const)))
  }
  return { zugangsgrund: toMap('LehrerZugangsgrund'), abgangsgrund: toMap('LehrerAbgangsgrund') }
}

// ── Abschnittsbezogene Lehrerdaten ───────────────────────────────────────────

export interface LehrerAbschnittKataloge {
  rechtsverhaeltnisse: HistorisierterKatalog
  beschaeftigungsarten: HistorisierterKatalog
  einsatzstatus: HistorisierterKatalog
  gruende: Record<'anrechnung' | 'mehrleistung' | 'minderleistung', HistorisierterKatalog>
}

export async function fetchLehrerAbschnittKataloge(): Promise<LehrerAbschnittKataloge> {
  const data = await fetchAllInOne()
  const lade = (name: string) => {
    if (!data[name]) throw new Error(`Katalog „${name}“ fehlt in allinone.json`)
    return historisierterKatalog(data[name])
  }
  return {
    rechtsverhaeltnisse:  lade('LehrerRechtsverhaeltnis'),
    beschaeftigungsarten: lade('LehrerBeschaeftigungsart'),
    einsatzstatus:        lade('LehrerEinsatzstatus'),
    gruende: {
      anrechnung:     lade('LehrerAnrechnungsgrund'),
      mehrleistung:   lade('LehrerMehrleistungsarten'),
      minderleistung: lade('LehrerMinderleistungsarten'),
    },
  }
}

// ── Lehrämter, Lehrbefähigungen und Fachrichtungen ───────────────────────────

/** Schlüssel (Großschreibung) → IDs */
export type SchluesselKatalog = Map<string, { id: number; alleIds: number[] }>

export interface LehrerQualifikationKataloge {
  lehramt: SchluesselKatalog
  lehrbefaehigung: SchluesselKatalog
  fachrichtung: SchluesselKatalog
  anerkennung: Record<'lehramt' | 'lehrbefaehigung' | 'fachrichtung', SchluesselKatalog>
}

/**
 * Befähigungen gelten über ihre Katalogfassung hinaus. Deshalb wird kein Schlüssel wegen seines Alters
 * abgelehnt: Gesendet wird die im Schuljahr gültige Fassung, sonst die neueste.
 */
export async function fetchLehrerQualifikationKataloge(schuljahr: number): Promise<LehrerQualifikationKataloge> {
  const data = await fetchAllInOne()
  const lade = (name: string): SchluesselKatalog => {
    if (!data[name]) throw new Error(`Katalog „${name}“ fehlt in allinone.json`)
    return new Map([...historisierterKatalog(data[name])].map(([schluessel, eintraege]) => {
      const gueltig = eintraege.find(e => (e.gueltigVon ?? -Infinity) <= schuljahr && schuljahr <= (e.gueltigBis ?? Infinity))
      return [schluessel, { id: (gueltig ?? eintraege[eintraege.length - 1]).id, alleIds: eintraege.map(e => e.id) }]
    }))
  }
  return {
    lehramt:         lade('LehrerLehramt'),
    lehrbefaehigung: lade('LehrerLehrbefaehigung'),
    fachrichtung:    lade('LehrerFachrichtung'),
    anerkennung: {
      lehramt:         lade('LehrerLehramtAnerkennung'),
      lehrbefaehigung: lade('LehrerLehrbefaehigungAnerkennung'),
      fachrichtung:    lade('LehrerFachrichtungAnerkennung'),
    },
  }
}

// ── Sprachen ─────────────────────────────────────────────────────────────────

interface FachHistorie extends AllinoneHistorie {
  istFremdsprache?: boolean
  istHKFS?: boolean
  istAusRegUFach?: boolean
}

/** Kataloge für den Sprachen-Import, bezogen auf das Schuljahr, gegen das auch der Server prüft */
export async function fetchSprachKataloge(schuljahr: number): Promise<SprachKataloge> {
  const [data, niveaus] = await Promise.all([
    fetchAllInOne(),
    getApiClient().get<{ id: number; kuerzel: string }[]>('/faecher/allgemein/sprachen/pruefungsniveaus'),
  ])
  const gueltige = (name: string): AllinoneHistorie[] =>
    (data[name]?.daten ?? []).flatMap(e => e.historie.filter(h =>
      (h.gueltigVon ?? -Infinity) <= schuljahr && schuljahr <= (h.gueltigBis ?? Infinity)))

  const sprachen = new Map<string, SprachEintrag>()
  for (const h of gueltige('Fach') as FachHistorie[]) {
    if (!h.istFremdsprache || h.schluessel !== h.kuerzel) continue
    const art = h.istHKFS ? 'herkunft' : h.istAusRegUFach ? 'ausserhalb' : 'regulaer'
    // Herkunftssprachen heißen im Katalog z. B. „Unterricht in der Herkunftssprache - Türkisch“
    const name = art === 'herkunft' ? h.text.replace(/^.*-/, '').trim() : h.text
    sprachen.set(h.kuerzel.toUpperCase(), { kuerzel: h.kuerzel, name, art })
  }

  const referenzniveaus = new Map<string, string>()
  for (const h of gueltige('Sprachreferenzniveau')) {
    referenzniveaus.set(h.schluessel.toUpperCase(), h.schluessel)
    referenzniveaus.set(h.kuerzel.toUpperCase(), h.schluessel)
  }

  const pruefungsniveaus = new Map<string, number>()
  for (const n of niveaus.data) {
    pruefungsniveaus.set(n.kuerzel.toUpperCase(), n.id)
    pruefungsniveaus.set(String(n.id), n.id)
  }

  return {
    sprachen,
    jahrgaenge: new Set(gueltige('Jahrgaenge').map(h => h.kuerzel.trim().toUpperCase())),
    referenzniveaus,
    pruefungsniveaus,
  }
}

// ── KAoA ─────────────────────────────────────────────────────────────────────

/** KAoA-Kataloge mit allen Historien-Einträgen; die Gültigkeit hängt vom Schuljahr der Zeile ab */
export async function fetchKAoAKataloge(): Promise<KAoAKataloge> {
  const data = await fetchAllInOne()
  const eintraege = (name: string): KAoAEintrag[] => {
    const katalog = data[name]
    if (!katalog) throw new Error(`Der Katalog „${name}“ fehlt in allinone.json`)
    return katalog.daten.flatMap(e => e.historie.map(h => ({ ...h, bezeichner: e.bezeichner })))
  }
  return {
    kategorien:        eintraege('KAOAKategorie'),
    merkmale:          eintraege('KAOAMerkmal'),
    zusatzmerkmale:    eintraege('KAOAZusatzmerkmal'),
    anschlussoptionen: eintraege('KAOAAnschlussoptionen'),
    berufsfelder:      eintraege('KAOABerufsfeld'),
    ebene4:            eintraege('KAOAEbene4'),
    jahrgaenge:        eintraege('Jahrgaenge'),
  }
}

// ── Herkunft (Schulbesuch) ───────────────────────────────────────────────────

function herkunftKataloge(data: AllinoneResponse): HerkunftKataloge {
  const eintraege = (name: string): HerkunftKatalogEintrag[] => data[name]?.daten ?? []
  return {
    herkunftsarten: eintraege('Herkunftsarten'),
    herkunftSchulform: eintraege('HerkunftSchulform'),
    herkunftSonstige: eintraege('HerkunftSonstige'),
  }
}

export async function fetchHerkunftKataloge(): Promise<HerkunftKataloge> {
  return herkunftKataloge(await fetchAllInOne())
}

// ── Schulform + Jahrgänge (aus allinone.json, ein einziger Fetch) ─────────────

export interface JahrgangKatalogEintrag {
  kuerzel: string
  text: string
  schulformen: string[]
}

export interface AllinoneSchulenKataloge {
  /** schluessel|kuerzel → DB-ID (für schulenKatalogToSchulEintrag) */
  schulformenMap: Map<string, number>
  /** SF-Schlüssel (z.B. "02") → Schulform-Kürzel (z.B. "G") */
  schulformKuerzelMap: Map<string, string>
  /** Jahrgang-Kürzel (z.B. "04") → Katalog-Eintrag inkl. gültiger Schulformen */
  jahrgaengeMap: Map<string, JahrgangKatalogEintrag>
  /** Gültige Schlüssel aus SchulabschlussAllgemeinbildend (z.B. "G", "K", "A") */
  schulabschlussAllgemeinbildendSet: Set<string>
  /** Gültige Schlüssel aus SchulabschlussBerufsbildend (einstellige Ziffern, z.B. "1", "2") */
  schulabschlussBerufsbildendSet: Set<string>
  /** Kürzel → DB-ID aus Uebergangsempfehlung */
  uebergangsempfehlungMap: Map<string, number>
  herkunft: HerkunftKataloge
}

export async function fetchAllinoneSchulenKataloge(): Promise<AllinoneSchulenKataloge> {
  const schulformenMap    = new Map<string, number>()
  const schulformKuerzelMap = new Map<string, string>()
  const jahrgaengeMap     = new Map<string, JahrgangKatalogEintrag>()
  const schulabschlussAllgemeinbildendSet = new Set<string>()
  const schulabschlussBerufsbildendSet    = new Set<string>()
  const uebergangsempfehlungMap = new Map<string, number>()
  let herkunft = herkunftKataloge({})
  try {
    const data = await fetchAllInOne()
    herkunft = herkunftKataloge(data)
    const raw  = data as Record<string, { version: number; daten: { bezeichner: string; idStatistik: string; historie: (AllinoneHistorie & { schulformen?: string[] })[] }[] } | undefined>

    // Schulformen
    for (const entry of (raw['Schulform']?.daten ?? [])) {
      const h = entry.historie.find(x => x.gueltigBis === null) ?? entry.historie[entry.historie.length - 1]
      if (!h) continue
      if (h.id)       { if (h.schluessel) schulformenMap.set(h.schluessel.trim(), h.id); if (h.kuerzel) schulformenMap.set(h.kuerzel.trim(), h.id) }
      if (h.schluessel && h.kuerzel) schulformKuerzelMap.set(h.schluessel.trim(), h.kuerzel.trim())
    }

    // Jahrgänge
    for (const entry of (raw['Jahrgaenge']?.daten ?? [])) {
      const h = entry.historie.find(x => x.gueltigBis === null) ?? entry.historie[entry.historie.length - 1]
      if (!h?.kuerzel) continue
      jahrgaengeMap.set(h.kuerzel.trim(), { kuerzel: h.kuerzel.trim(), text: h.text, schulformen: h.schulformen ?? [] })
    }

    // SchulabschlussAllgemeinbildend
    for (const entry of (raw['SchulabschlussAllgemeinbildend']?.daten ?? [])) {
      const h = entry.historie.find(x => x.gueltigBis === null) ?? entry.historie[entry.historie.length - 1]
      if (h?.schluessel) schulabschlussAllgemeinbildendSet.add(h.schluessel.trim())
    }

    // SchulabschlussBerufsbildend (einstellige Ziffern)
    for (const entry of (raw['SchulabschlussBerufsbildend']?.daten ?? [])) {
      const h = entry.historie.find(x => x.gueltigBis === null) ?? entry.historie[entry.historie.length - 1]
      if (h?.schluessel) schulabschlussBerufsbildendSet.add(h.schluessel.trim())
    }

    // Uebergangsempfehlung: kürzel → id
    for (const entry of (raw['Uebergangsempfehlung']?.daten ?? [])) {
      const h = entry.historie.find(x => x.gueltigBis === null) ?? entry.historie[entry.historie.length - 1]
      if (h?.kuerzel && h.id) uebergangsempfehlungMap.set(h.kuerzel.trim(), h.id)
    }
  } catch { /* Katalog nicht verfügbar → leere Strukturen */ }
  return { schulformenMap, schulformKuerzelMap, jahrgaengeMap, schulabschlussAllgemeinbildendSet, schulabschlussBerufsbildendSet, uebergangsempfehlungMap, herkunft }
}

/** @deprecated Nutze fetchAllinoneSchulenKataloge() */
export async function fetchSchulformenMap(): Promise<Map<string, number>> {
  return (await fetchAllinoneSchulenKataloge()).schulformenMap
}

// ── ZulaessigeKursart ────────────────────────────────────────────────────────

export async function fetchKursartenForSchulform(schulform: string): Promise<Set<string>> {
  const result = new Set<string>()
  try {
    const resp = await fetchAllInOne()
    const katalog = (resp as Record<string, { version: number; daten: KursartEintrag[] } | undefined>)['ZulaessigeKursart']
    if (!katalog?.daten) return result

    for (const eintrag of katalog.daten) {
      const aktiv = eintrag.historie.find(h => h.gueltigBis === null)
      if (!aktiv) continue
      if (aktiv.zulaessig.some(z => z.schulform === schulform))
        result.add(aktiv.kuerzel)
    }
  } catch { /* Katalog nicht verfügbar → keine Einschränkung */ }
  return result
}

// ── Kataloge laden ────────────────────────────────────────────────────────────

export async function loadKataloge(): Promise<ImportKataloge> {
  const kataloge: ImportKataloge = {}
  const [allinoneResult, religionenResult, orteResult] = await Promise.allSettled([
    fetchAllInOne(),
    fetchReligionenRaw(),
    fetchOrte(),
  ])

  const allinone = allinoneResult.status === 'fulfilled' ? allinoneResult.value : undefined
  if (allinone?.Nationalitaeten) kataloge.nationalitaetenById  = parseNationalitaetenById(allinone.Nationalitaeten)
  if (allinone?.Jahrgaenge)      kataloge.jahrgangAsd          = jahrgangAsdKataloge(allinone)
  if (allinone?.Verkehrssprache) kataloge.verkehrssprachenById = parseVerkehrssprachenById(allinone.Verkehrssprache)
  if (religionenResult.status === 'fulfilled') {
    kataloge.religionen = buildReligionMap(withReligionKuerzel(religionenResult.value, allinone?.Religion))
  }
  if (orteResult.status === 'fulfilled')       kataloge.orte       = orteResult.value

  return kataloge
}

// ── Landeskataloge für „Weitere Kataloge“ ────────────────────────────────────

type KatalogHistorie = AllinoneHistorie & {
  istBK?: boolean
  bkIndex?: number | null
  fkSchluessel?: string
  fkSchluessel2?: string
  bezeichnungM?: string | null
  bezeichnungW?: string | null
  ebene1?: string | null
  ebene2?: string | null
  ebene3?: string | null
  dqrNiveau?: string | null
}

function historien(data: AllinoneResponse, name: string): KatalogHistorie[] {
  return (data[name]?.daten ?? []).flatMap(e => e.historie as KatalogHistorie[]).filter(h => typeof h.id === 'number')
}

function gueltigIn(h: AllinoneHistorie, schuljahr: number): boolean {
  return (h.gueltigVon ?? -Infinity) <= schuljahr && schuljahr <= (h.gueltigBis ?? Infinity)
}

function coreTypeEintrag(h: AllinoneHistorie): CoreTypeEintrag {
  return { id: h.id, schluessel: (h.schluessel ?? '').trim(), kuerzel: (h.kuerzel ?? '').trim(), text: h.text ?? '' }
}

/** Im Schuljahr gültige Einträge nach Kürzel und Schlüssel (groß) sowie alle Einträge nach ID */
function katalogMaps(data: AllinoneResponse, name: string, schuljahr: number): {
  gueltig: Map<string, CoreTypeEintrag>
  byId: Map<number, CoreTypeEintrag>
} {
  const gueltig = new Map<string, CoreTypeEintrag>()
  const byId = new Map<number, CoreTypeEintrag>()
  for (const h of historien(data, name)) {
    const e = coreTypeEintrag(h)
    byId.set(e.id, e)
    if (!gueltigIn(h, schuljahr)) continue
    if (e.kuerzel) gueltig.set(e.kuerzel.toUpperCase(), e)
    if (e.schluessel && !gueltig.has(e.schluessel.toUpperCase())) gueltig.set(e.schluessel.toUpperCase(), e)
  }
  return { gueltig, byId }
}

export async function fetchWeitereKatalogeKontext(schuljahr: number): Promise<KatalogKontext> {
  const data = await fetchAllInOne()

  const foerderschwerpunkte = katalogMaps(data, 'Foerderschwerpunkt', schuljahr)
  const religionen = katalogMaps(data, 'Religion', schuljahr)
  const schulformen = katalogMaps(data, 'Schulform', schuljahr)
  const herkunftSchulformen = katalogMaps(data, 'HerkunftSchulform', schuljahr)

  const gliederungen = new Map<string, GliederungEintrag>()
  const gliederungenById = new Map<number, GliederungEintrag>()
  for (const h of historien(data, 'Schulgliederung')) {
    const e: GliederungEintrag = { ...coreTypeEintrag(h), istBK: h.istBK === true, bkIndex: h.bkIndex ?? null }
    gliederungenById.set(e.id, e)
    if (gueltigIn(h, schuljahr) && e.kuerzel) gliederungen.set(e.kuerzel.toUpperCase(), e)
  }

  const fachklassen = new Map<string, FachklasseKatalogEintrag>()
  const fachklassenById = new Map<number, FachklasseKatalogEintrag>()
  for (const h of historien(data, 'Fachklasse')) {
    if (typeof h.bkIndex !== 'number' || !h.fkSchluessel) continue
    const e: FachklasseKatalogEintrag = {
      ...coreTypeEintrag(h),
      bkIndex: h.bkIndex,
      fkSchluessel: h.fkSchluessel.trim(),
      fkSchluessel2: (h.fkSchluessel2 ?? '').trim(),
      bezeichnungM: h.bezeichnungM ?? null,
      bezeichnungW: h.bezeichnungW ?? null,
      ebene1: h.ebene1 ?? null,
      ebene2: h.ebene2 ?? null,
      ebene3: h.ebene3 ?? null,
      dqrNiveau: h.dqrNiveau ?? null,
    }
    fachklassenById.set(e.id, e)
    if (gueltigIn(h, schuljahr)) {
      fachklassen.set(fachklasseSchluessel(e.bkIndex, `${e.fkSchluessel}${e.fkSchluessel2}`.toUpperCase()), e)
    }
  }

  const dqrNiveaus = new Map<string, number>()
  for (const h of historien(data, 'DQRNiveau')) {
    if (gueltigIn(h, schuljahr) && h.schluessel) dqrNiveaus.set(h.schluessel.trim(), h.id)
  }

  return {
    schuljahr,
    foerderschwerpunkte: foerderschwerpunkte.gueltig,
    religionen: religionen.gueltig,
    religionenById: religionen.byId,
    gliederungen,
    gliederungenById,
    fachklassen,
    fachklassenById,
    dqrNiveaus,
    schulformen: schulformen.gueltig,
    schulformenById: schulformen.byId,
    herkunftSchulformen: herkunftSchulformen.gueltig,
    herkunftSchulformenById: herkunftSchulformen.byId,
  }
}

// ── Kataloge der Schulmerkmale ───────────────────────────────────────────────

const SCHUL_MERKMAL_KATALOGE: SchulMerkmalKatalog[] = [
  'FormGebundenerGanztag', 'FormOffenerGanztag', 'FormBilingualerUnterricht', 'Talentschule', 'Reformpaedagogik',
]

/** Im Schuljahr gültige Einträge der Merkmal-Kataloge; Kataloge, die der Server nicht kennt, fehlen */
export async function fetchSchulMerkmalKataloge(schuljahr: number): Promise<SchulMerkmalKataloge> {
  const data = await fetchAllInOne()
  const kataloge: SchulMerkmalKataloge = {}
  for (const name of SCHUL_MERKMAL_KATALOGE) {
    if (!data[name]) continue
    kataloge[name] = historien(data, name)
      .filter(h => gueltigIn(h, schuljahr))
      .map(h => ({ ...coreTypeEintrag(h), schulformen: (h as { schulformen?: string[] }).schulformen ?? null }))
  }
  return kataloge
}
