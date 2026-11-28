/**
 * Steuerdatei für Zeugnisse als Word-Serienbrief: je Klasse eine Datei, je Schüler eine Zeile.
 * Die ersten Spalten heißen wie in SchILD-NRW, damit dort erstellte Vorlagen weiter funktionieren.
 */
import { VERSETZUNGSVERMERKE } from '@/models/SchuelerLernabschnitt'

// ── Antworten des SVWS-Servers (nur die benötigten Attribute) ────────────────

export interface ZeugnisKlasse {
  id: number
  kuerzel: string | null
  idJahrgang: number | null
  sortierung?: number
  /** Lehrer-IDs in der Reihenfolge der Klassenleitungen */
  klassenLeitungen: number[]
  schueler: { id: number; nachname: string; vorname: string; status: number }[]
  kuerzelFolgeklasse: string | null
}

export interface ZeugnisLehrer {
  id: number
  anrede?: string | null
  titel?: string | null
  vorname?: string | null
  nachname?: string | null
}

export interface ZeugnisStammdaten {
  id: number
  nachname: string
  vorname: string
  alleVornamen?: string | null
  geschlecht: number
  geburtsdatum: string | null
  geburtsort: string | null
  strassenname: string | null
  hausnummer: string | null
  hausnummerZusatz: string | null
  wohnortID: number | null
  telefon: string | null
  idStaatsangehoerigkeit: number | null
  religionID: number | null
  druckeKonfessionAufZeugnisse: boolean
  religionabmeldung: string | null
  religionanmeldung: string | null
}

export interface ZeugnisLeistung {
  fachID: number
  kursID: number | null
  kursart: string | null
  aufZeugnis: boolean
  note: string | null
  istGemahnt: boolean
  istEpochal: boolean
  geholtJahrgangAbgeschlossen: string | null
  textFachbezogeneLernentwicklung: string | null
  fehlstundenGesamt: number | null
  fehlstundenUnentschuldigt: number | null
}

export interface ZeugnisLernabschnitt {
  wechselNr: number
  /** Schulbesuchsjahre in der Schuleingangsphase: 1 bis 3 für E1 bis E3 */
  idEpJahre: number | null
  jahrgangID: number | null
  folgeklassenID: number | null
  datumKonferenz: string | null
  datumZeugnis: string | null
  idVersetzungsvermerk: number | null
  idKlassenart: number | null
  fehlstundenGesamt: number | null
  fehlstundenUnentschuldigt: number | null
  hatZieldifferentenUnterricht: boolean
  foerderschwerpunkt1ID: number | null
  foerderschwerpunkt2ID: number | null
  sonderpaedagogeID: number | null
  abschluss: string | null
  abschlussBerufsbildend: string | null
  bemerkungen: {
    zeugnisAllgemein?: string | null
    zeugnisASV?: string | null
    zeugnisLELS?: string | null
    zeugnisAUE?: string | null
  } | null
  leistungsdaten: ZeugnisLeistung[]
}

export interface ZeugnisFach {
  id: number
  kuerzel: string
  bezeichnung: string | null
  bezeichnungZeugnis: string | null
  sortierung?: number | null
}

export interface ZeugnisKurs {
  id: number
  kuerzel: string
  bezeichnungZeugnis: string | null
}

export interface ZeugnisNote {
  text: string
  punkte: number | null
}

export interface ZeugnisKataloge {
  schulNr: string
  /** Bis zu drei Zeilen der Schulbezeichnung */
  schulBezeichnung: string[]
  /** z. B. 2026/27 */
  schuljahr: string
  halbjahr: string
  schulOrt: string
  /** Schuljahr * 10 + Abschnitt, z. B. 20261 */
  semester: string
  jahrgaenge: Map<number, { kuerzel: string; statistik: string }>
  lehrer: Map<number, ZeugnisLehrer>
  faecher: Map<number, ZeugnisFach>
  kurse: Map<number, ZeugnisKurs>
  orte: Map<number, { plz: string | null; ortsname: string | null }>
  religionen: Map<number, string>
  staatsangehoerigkeiten: Map<number, string>
  /** ID im Förderschwerpunkt-Katalog der Schule → Klartext */
  foerderschwerpunkte: Map<number, string>
  klassenarten: Map<number, string>
  /** Notenkürzel → Klartext und Punkte */
  noten: Map<string, ZeugnisNote>
  uebergangsempfehlungen: Map<number, string>
  /** Schüler-ID → Lernstandsbericht; null, wenn nicht ermittelbar */
  lernstandsberichte: Map<number, boolean> | null
}

export interface ZeugnisSchueler {
  stammdaten: ZeugnisStammdaten
  lernabschnitt: ZeugnisLernabschnitt
  idUebergangsempfehlung: number | null
}

// ── Optionen ─────────────────────────────────────────────────────────────────

export type FachSpalte =
  | 'FachKrz' | 'ZeugnisBez' | 'Note' | 'Kursart' | 'Kurs' | 'FachBemerkung'
  | 'EpochenUnterricht' | 'AbgeschlossenIn' | 'Mahnung' | 'FehlStd_gesamt' | 'FehlStd_unentschuldigt'

export const FACH_SPALTEN: { key: FachSpalte; label: string }[] = [
  { key: 'FachKrz',                label: 'Fachkürzel' },
  { key: 'ZeugnisBez',             label: 'Zeugnisbezeichnung' },
  { key: 'Note',                   label: 'Note' },
  { key: 'Kursart',                label: 'Kursart' },
  { key: 'Kurs',                   label: 'Kurs' },
  { key: 'FachBemerkung',          label: 'Fachbezogene Bemerkung' },
  { key: 'EpochenUnterricht',      label: 'Epochenunterricht' },
  { key: 'AbgeschlossenIn',        label: 'Abgeschlossen in Jahrgang' },
  { key: 'Mahnung',                label: 'Mahnung' },
  { key: 'FehlStd_gesamt',         label: 'Fehlstunden gesamt' },
  { key: 'FehlStd_unentschuldigt', label: 'Fehlstunden unentschuldigt' },
]

export type NotenFormat = 'klartext' | 'kuerzel' | 'punkte'

export interface ZeugnisOptionen {
  fachSpalten: FachSpalte[]
  notenFormat: NotenFormat
  nurAufZeugnis: boolean
  schulleiter: string
  wiederbeginn: string
}

// ── Aufbereitung ─────────────────────────────────────────────────────────────

const GESCHLECHT_TEXT: Record<number, string> = { 3: 'männlich', 4: 'weiblich', 5: 'divers', 6: 'ohne Angabe' }

const VERSETZUNG_KLARTEXT: Record<string, string> = {
  V: 'Versetzt', VN: 'Versetzt, Anforderungen nicht erfüllt', VV: 'Vorversetzt', FR: 'Freiwillig zurück',
  N: 'Nicht versetzt', NP: 'Nicht versetzt, Nachprüfung möglich', A: 'Abschluss',
  BE: 'Verbleib in der Schuleingangsphase', BS: 'Verbleib in Stufe', VP: 'Versetzung auf Probe',
}

/** ISO-Datum (JJJJ-MM-TT) → TT.MM.JJJJ */
export function formatDatum(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}.${m[2]}.${m[1]}` : (iso ?? '')
}

/** „Hans-Peter“ → „H.-P.“, bei mehreren Vornamen nur der erste: „Petra Maria“ → „P.“ */
export function vornameKurz(vorname: string | null | undefined): string {
  const erster = (vorname ?? '').trim().split(/\s+/)[0]
  return erster.split('-').filter(Boolean).map(teil => `${teil[0]}.`).join('-')
}

/** Verweildauer in der Schuleingangsphase je ID aus dem Katalog „PrimarstufeSchuleingangsphaseBesuchsjahre“ */
const VERWEILDAUER_EINGANGSPHASE: Record<number, string> = { 1: '1 Jahr', 2: '2 Jahre', 3: '3 Jahre' }

const jaNein = (wert: boolean): string => (wert ? 'Ja' : 'Nein')

const zahl = (wert: number | null | undefined): string => (wert == null ? '' : String(wert))

/** Serienbrieffelder dürfen in Word nur Buchstaben, Ziffern und Unterstriche enthalten */
function feldname(name: string): string {
  return name.replace(/[^\p{L}\p{N}_]/gu, '_')
}

/** anredeSpalte: Die Anrede der Klassenleitung heißt in SchILD-NRW „LehrerAnrede“ */
function lehrerWerte(praefix: string, lehrer: ZeugnisLehrer | undefined, anredeSpalte = `${praefix}Anrede`): Record<string, string> {
  return {
    [praefix]: lehrer?.nachname ?? '',
    [`${praefix}Vorname`]: lehrer?.vorname ?? '',
    [anredeSpalte]: lehrer?.anrede ?? '',
    [`${praefix}Titel`]: lehrer?.titel ?? '',
    [`${praefix}VornameKurz`]: vornameKurz(lehrer?.vorname),
  }
}

function klassenlehrerBezeichnung(lehrer: ZeugnisLehrer | undefined): string {
  if (!lehrer) return ''
  if (lehrer.anrede === 'Herr') return 'Klassenlehrer'
  if (lehrer.anrede === 'Frau') return 'Klassenlehrerin'
  return 'Klassenlehrer/-in'
}

function notenWert(note: string | null, format: NotenFormat, noten: Map<string, ZeugnisNote>): string {
  if (!note) return ''
  if (format === 'kuerzel') return note
  const eintrag = noten.get(note)
  if (format === 'punkte') return eintrag?.punkte != null ? String(eintrag.punkte) : note
  return eintrag?.text || note
}

function folgeklasse(
  la: ZeugnisLernabschnitt, klasse: ZeugnisKlasse, klassen: ZeugnisKlasse[], k: ZeugnisKataloge,
): { klasse: string; jahrgang: string } {
  // Die individuelle Folgeklasse des Schülers hat Vorrang vor der Folgeklasse seiner Klasse
  const individuell = la.folgeklassenID != null ? klassen.find(c => c.id === la.folgeklassenID) : undefined
  const kuerzel = individuell?.kuerzel ?? klasse.kuerzelFolgeklasse ?? ''
  const ziel = individuell ?? klassen.find(c => c.kuerzel === kuerzel)
  const jahrgang = ziel?.idJahrgang != null ? k.jahrgaenge.get(ziel.idJahrgang)?.kuerzel : undefined
  return { klasse: kuerzel, jahrgang: jahrgang ?? '' }
}

function schuelerWerte(
  s: ZeugnisSchueler, klasse: ZeugnisKlasse, klassen: ZeugnisKlasse[], k: ZeugnisKataloge, o: ZeugnisOptionen,
): Record<string, string> {
  const { stammdaten: p, lernabschnitt: la } = s
  const ort = p.wohnortID != null ? k.orte.get(p.wohnortID) : undefined
  const jahrgang = la.jahrgangID != null ? k.jahrgaenge.get(la.jahrgangID) : undefined
  const vermerk = [...VERSETZUNGSVERMERKE].find(([, id]) => id === la.idVersetzungsvermerk)?.[0] ?? ''
  const folge = folgeklasse(la, klasse, klassen, k)
  const leitung = klasse.klassenLeitungen.map(id => k.lehrer.get(id))
  const aus = <T>(map: Map<number, T>, id: number | null): T | undefined => (id != null ? map.get(id) : undefined)

  return {
    // Spalten wie in SchILD-NRW
    Name: p.nachname,
    NamensZusatz: '', // führt der SVWS-Server nicht getrennt vom Nachnamen
    Vorname: p.vorname,
    Geburtsdatum: formatDatum(p.geburtsdatum),
    Geburtsort: p.geburtsort ?? '',
    Geschlecht: zahl(p.geschlecht),
    GeschlechtText: GESCHLECHT_TEXT[p.geschlecht] ?? '',
    Klasse: klasse.kuerzel ?? '',
    Jahrgang: jahrgang?.kuerzel ?? '',
    SchulbesuchsJahre: jahrgang?.statistik ?? '',
    AktSemesterNr: k.semester,
    Versetzungsvermerk: vermerk,
    VersetzungText: VERSETZUNG_KLARTEXT[vermerk] ?? '',
    Konferenzdatum: formatDatum(la.datumKonferenz),
    ZeugnisDatum: formatDatum(la.datumZeugnis),
    WiederBeginn: o.wiederbeginn,
    SchulOrt: k.schulOrt,
    Folgeklasse: folge.klasse,
    FolgeJahrgang: folge.jahrgang,
    ...lehrerWerte('KlassenLehrer', leitung[0], 'LehrerAnrede'),
    TextKlassenLehrerIn: klassenlehrerBezeichnung(leitung[0]),
    Straße: [p.strassenname, p.hausnummer, p.hausnummerZusatz].filter(Boolean).join(' '),
    PLZ: ort?.plz ?? '',
    OrtsName: ort?.ortsname ?? '',
    Telefon: p.telefon ?? '',
    Staatsangehörigkeit: aus(k.staatsangehoerigkeiten, p.idStaatsangehoerigkeit) ?? '',
    Religion: p.druckeKonfessionAufZeugnisse ? aus(k.religionen, p.religionID) ?? '' : '',
    Religionsabmeldung: formatDatum(p.religionabmeldung),
    Religionsanmeldung: formatDatum(p.religionanmeldung),
    IDNr: String(p.id),
    Schulleiter: o.schulleiter,
    Übergangsempfehlung_5: aus(k.uebergangsempfehlungen, s.idUebergangsempfehlung) ?? '',
    SchulNr: k.schulNr,
    // Weitere Angaben
    Schulbezeichnung1: k.schulBezeichnung[0] ?? '',
    Schulbezeichnung2: k.schulBezeichnung[1] ?? '',
    Schulbezeichnung3: k.schulBezeichnung[2] ?? '',
    Schuljahr: k.schuljahr,
    Halbjahr: k.halbjahr,
    Verweildauer_Eingangsphase: VERWEILDAUER_EINGANGSPHASE[la.idEpJahre ?? 0] ?? '',
    AlleVornamen: p.alleVornamen ?? '',
    ...lehrerWerte('StvKlassenLehrer', leitung[1]),
    ...lehrerWerte('Sonderpaedagoge', aus(k.lehrer, la.sonderpaedagogeID)),
    Lernstandsbericht: k.lernstandsberichte?.has(p.id) ? jaNein(k.lernstandsberichte.get(p.id)!) : '',
    Foerderschwerpunkt1: aus(k.foerderschwerpunkte, la.foerderschwerpunkt1ID) ?? '',
    Foerderschwerpunkt2: aus(k.foerderschwerpunkte, la.foerderschwerpunkt2ID) ?? '',
    Zieldifferent: jaNein(la.hatZieldifferentenUnterricht),
    Klassenart: aus(k.klassenarten, la.idKlassenart) ?? '',
    FehlStd_gesamt: zahl(la.fehlstundenGesamt),
    FehlStd_unentschuldigt: zahl(la.fehlstundenUnentschuldigt),
    Abschluss: la.abschluss ?? '',
    Abschluss_Berufsbezogen: la.abschlussBerufsbildend ?? '',
    ZeugnisBemerkung: la.bemerkungen?.zeugnisAllgemein ?? '',
    ASV: la.bemerkungen?.zeugnisASV ?? '',
    AUE: la.bemerkungen?.zeugnisAUE ?? '',
    LELS: la.bemerkungen?.zeugnisLELS ?? '',
  }
}

function fachWert(
  spalte: FachSpalte, l: ZeugnisLeistung, fach: ZeugnisFach | undefined, k: ZeugnisKataloge, o: ZeugnisOptionen,
): string {
  const kurs = l.kursID != null ? k.kurse.get(l.kursID) : undefined
  switch (spalte) {
    case 'FachKrz':                return fach?.kuerzel ?? ''
    case 'ZeugnisBez':             return kurs?.bezeichnungZeugnis || fach?.bezeichnungZeugnis || fach?.bezeichnung || ''
    case 'Note':                   return notenWert(l.note, o.notenFormat, k.noten)
    case 'Kursart':                return l.kursart ?? ''
    case 'Kurs':                   return kurs?.kuerzel ?? ''
    case 'FachBemerkung':          return l.textFachbezogeneLernentwicklung ?? ''
    case 'EpochenUnterricht':      return jaNein(l.istEpochal)
    case 'AbgeschlossenIn':        return l.geholtJahrgangAbgeschlossen ?? ''
    case 'Mahnung':                return jaNein(l.istGemahnt)
    case 'FehlStd_gesamt':         return zahl(l.fehlstundenGesamt)
    case 'FehlStd_unentschuldigt': return zahl(l.fehlstundenUnentschuldigt)
  }
}

export interface Steuerdatei {
  spalten: string[]
  zeilen: Record<string, string>[]
}

/**
 * Baut die Steuerdatei einer Klasse. Die Fachspalten (z. B. D_Note) umfassen alle Fächer der Klasse,
 * damit eine Vorlage für alle Schüler passt; nicht belegte Fächer bleiben leer.
 */
export function baueSteuerdatei(
  schueler: ZeugnisSchueler[], klasse: ZeugnisKlasse, klassen: ZeugnisKlasse[], k: ZeugnisKataloge, o: ZeugnisOptionen,
): Steuerdatei {
  const relevant = schueler.map(s =>
    s.lernabschnitt.leistungsdaten.filter(l => !o.nurAufZeugnis || l.aufZeugnis))

  // Wie oft kommt ein Fach höchstens bei einem Schüler vor? Weitere Belegungen erhalten eigene Spalten (AG_2)
  const anzahlJeFach = new Map<number, number>()
  for (const leistungen of relevant) {
    const anzahl = new Map<number, number>()
    for (const l of leistungen) anzahl.set(l.fachID, (anzahl.get(l.fachID) ?? 0) + 1)
    for (const [id, n] of anzahl) anzahlJeFach.set(id, Math.max(n, anzahlJeFach.get(id) ?? 0))
  }

  const faecher = [...anzahlJeFach.keys()].sort((a, b) => {
    const fa = k.faecher.get(a)
    const fb = k.faecher.get(b)
    return (fa?.sortierung ?? 0) - (fb?.sortierung ?? 0) || (fa?.kuerzel ?? '').localeCompare(fb?.kuerzel ?? '', 'de')
  })

  const praefixe = new Set<string>()
  const fachPraefixe = new Map<number, string[]>()
  for (const id of faecher) {
    const basis = feldname(k.faecher.get(id)?.kuerzel ?? `Fach${id}`)
    const liste: string[] = []
    for (let nr = 1; liste.length < anzahlJeFach.get(id)!; nr++) {
      const praefix = nr === 1 ? basis : `${basis}_${nr}`
      // Word unterscheidet bei Feldnamen keine Groß-/Kleinschreibung
      if (praefixe.has(praefix.toLowerCase())) continue
      praefixe.add(praefix.toLowerCase())
      liste.push(praefix)
    }
    fachPraefixe.set(id, liste)
  }

  // Reihenfolge der Fachspalten unabhängig von der Reihenfolge der Auswahl
  const spaltenAuswahl = FACH_SPALTEN.map(s => s.key).filter(s => o.fachSpalten.includes(s))
  const fachSpaltennamen = spaltenAuswahl.length === 0 ? [] : faecher.flatMap(id =>
    fachPraefixe.get(id)!.flatMap(praefix => spaltenAuswahl.map(s => `${praefix}_${s}`)))

  const zeilen = schueler.map((s, i) => {
    const zeile = schuelerWerte(s, klasse, klassen, k, o)
    const belegt = new Map<number, number>()
    for (const l of relevant[i]) {
      const nr = belegt.get(l.fachID) ?? 0
      belegt.set(l.fachID, nr + 1)
      const praefix = fachPraefixe.get(l.fachID)![nr]
      for (const s2 of spaltenAuswahl) zeile[`${praefix}_${s2}`] = fachWert(s2, l, k.faecher.get(l.fachID), k, o)
    }
    return zeile
  })

  const stammSpalten = zeilen.length > 0
    ? Object.keys(schuelerWerte(schueler[0], klasse, klassen, k, o))
    : []
  return { spalten: [...stammSpalten, ...fachSpaltennamen], zeilen }
}

/**
 * Textform der Steuerdatei. Alle Werte stehen in Anführungszeichen, Zeilenumbrüche werden wie in SchILD-NRW
 * durch Leerzeichen ersetzt, damit ein Datensatz immer genau eine Zeile ist.
 */
export function steuerdateiText({ spalten, zeilen }: Steuerdatei): string {
  const wert = (v: string) => `"${v.replace(/\s*[\r\n]+\s*/g, ' ').trim().replace(/"/g, '""')}"`
  return [spalten.join(';'), ...zeilen.map(z => spalten.map(s => wert(z[s] ?? '')).join(';'))].join('\r\n') + '\r\n'
}
