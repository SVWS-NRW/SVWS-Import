import type { ImportDaten } from '@/models/SchuelerImportZeile'
import type { BetriebDetails, AnsprechpartnerDetails } from '@/models/Betriebe'
import type { OrtKatalogEintrag } from '@/models/ImportSchema'
import {
  BETRIEB_MAX_LAENGEN,
  AUSBILDER_MAX_LAENGE,
  type SchuelerBetriebImportRow,
  type BetriebAngaben,
  type NeuerBetrieb,
} from '@/models/SchuelerBetrieb'
import { resolveWohnortId } from '@/services/katalogService'
import { parseJaNein, jaNeinFehler } from '@/utils/jaNein'
import { norm, resolveKatalogEintrag, type KatalogVerzeichnis, type FeldFehler } from '@/utils/schuelerAbgleich'
import type { VergleichsBetrieb } from '@/utils/betriebAehnlichkeit'

export interface SchuelerBetriebKataloge {
  betriebe: BetriebDetails[]
  betriebVerzeichnis: KatalogVerzeichnis
  orte: Map<string, OrtKatalogEintrag>
  ortNachId: Map<number, OrtKatalogEintrag>
  /** Kürzel (lowercase) → ID */
  lehrer: Map<string, number>
  /** null = Katalog konnte nicht geladen werden */
  beschaeftigungsarten: KatalogVerzeichnis | null
}

export function betriebPlz(betrieb: BetriebDetails, kataloge: SchuelerBetriebKataloge): string {
  return (betrieb.idOrt ? kataloge.ortNachId.get(betrieb.idOrt)?.plz?.trim() : '') ?? ''
}

export function alsVergleichsBetrieb(betrieb: BetriebDetails, kataloge: SchuelerBetriebKataloge): VergleichsBetrieb {
  const name = betrieb.name?.trim() ?? ''
  const zusatz = betrieb.nameZusatz?.trim()
  return {
    namen: zusatz ? [name, `${name} ${zusatz}`] : [name],
    strasse: betrieb.strasse ?? '',
    hausnummer: `${betrieb.hausnummer ?? ''}${betrieb.hausnummerZusatz ?? ''}`,
    plz: betriebPlz(betrieb, kataloge),
    telefonnummern: [betrieb.telefon1, betrieb.telefon2, betrieb.fax, ...(betrieb.ansprechpartner ?? []).map(a => a.telefon)]
      .filter((n): n is string => !!n),
  }
}

export const angabenAlsVergleichsBetrieb = (a: BetriebAngaben): VergleichsBetrieb => ({
  namen: [a.name],
  strasse: a.strasse,
  hausnummer: a.hausnummer,
  plz: a.plz,
  telefonnummern: a.telefon ? [a.telefon] : [],
})

type BetriebTreffer =
  | { art: 'vorhanden'; id: number }
  | { art: 'entscheiden'; schluessel: string; idGleicherName: number | null }
  | { art: 'fehler'; fehler: FeldFehler }

/**
 * Zuordnung allein aus der Zeile und dem Katalog: über die ID oder den exakten Namen. Der Server lässt
 * keinen Namen doppelt zu; weicht aber die PLZ ab, kann eine andere Filiale gemeint sein.
 */
export function findeBetrieb(row: SchuelerBetriebImportRow, kataloge: SchuelerBetriebKataloge): BetriebTreffer {
  const rawId = row.betriebId.trim()
  const name = row.betrieb.trim()
  if (!rawId && !name) return { art: 'fehler', fehler: { feld: 'betrieb', text: 'Betrieb fehlt' } }

  // In diesem Lauf aus genau dieser Schreibweise angelegt oder ihr zugeordnet
  const e = row._entscheidung
  if (!rawId && e?.wahl.typ === 'angelegt' && e.schluessel === norm(name) && kataloge.betriebVerzeichnis.nachId.has(e.wahl.id)) {
    return { art: 'vorhanden', id: e.wahl.id }
  }

  if (!rawId && !kataloge.betriebVerzeichnis.nachName.has(norm(name))) {
    // Neu ist nur ein unbekannter Name; eine unbekannte ID bleibt ein Fehler
    return { art: 'entscheiden', schluessel: norm(name), idGleicherName: null }
  }

  const treffer = resolveKatalogEintrag(kataloge.betriebVerzeichnis, rawId, name, 'Betrieb', { id: 'betriebId', name: 'betrieb' })
  if (!('id' in treffer)) return { art: 'fehler', fehler: treffer }
  const plz = row.plz.trim()
  const betrieb = kataloge.betriebe.find(b => b.id === treffer.id)
  const vorhandenePlz = betrieb ? betriebPlz(betrieb, kataloge) : ''
  if (!rawId && plz && vorhandenePlz && plz !== vorhandenePlz) {
    return { art: 'entscheiden', schluessel: `plz|${treffer.id}|${plz}`, idGleicherName: treffer.id }
  }
  return { art: 'vorhanden', id: treffer.id }
}

const ANGABEN: { feld: keyof BetriebAngaben; zeile: keyof SchuelerBetriebImportRow; label: string }[] = [
  { feld: 'name', zeile: 'betrieb', label: 'Name' },
  { feld: 'strasse', zeile: 'strasse', label: 'Straße' },
  { feld: 'hausnummer', zeile: 'hausnummer', label: 'Hausnummer' },
  { feld: 'plz', zeile: 'plz', label: 'PLZ' },
  { feld: 'ort', zeile: 'ort', label: 'Ort' },
  { feld: 'telefon', zeile: 'telefon', label: 'Telefon' },
]

/** Fasst die Angaben mehrerer Zeilen zusammen; je Feld zählt die erste ausgefüllte Zelle */
export function fasseAngabenZusammen(rows: SchuelerBetriebImportRow[]): { angaben: BetriebAngaben; abweichungen: string[] } {
  const angaben: BetriebAngaben = { name: '', strasse: '', hausnummer: '', plz: '', ort: '', telefon: '' }
  const abweichungen: string[] = []
  for (const { feld, zeile, label } of ANGABEN) {
    const werte = rows.map(r => String(r[zeile]).trim()).filter(Boolean)
    angaben[feld] = werte[0] ?? ''
    if (new Set(werte.map(norm)).size > 1) abweichungen.push(label)
  }
  return { angaben, abweichungen }
}

/** Alle Betriebe der offenen Zeilen, über die entschieden werden muss */
export function sammleNeueBetriebe(rows: SchuelerBetriebImportRow[], kataloge: SchuelerBetriebKataloge): NeuerBetrieb[] {
  const gruppen = new Map<string, { rows: SchuelerBetriebImportRow[]; idGleicherName: number | null }>()
  for (const row of rows) {
    if (row._sent) continue
    const treffer = findeBetrieb(row, kataloge)
    if (treffer.art !== 'entscheiden') continue
    const gruppe = gruppen.get(treffer.schluessel)
    if (gruppe) gruppe.rows.push(row)
    else gruppen.set(treffer.schluessel, { rows: [row], idGleicherName: treffer.idGleicherName })
  }
  return [...gruppen].map(([schluessel, g]) => ({
    schluessel,
    anzahl: g.rows.length,
    idGleicherName: g.idGleicherName,
    ...fasseAngabenZusammen(g.rows),
  }))
}

/**
 * Zeilen, aus denen ein neuer Betrieb entsteht: zuerst die mit seiner Schreibweise, dann die als
 * „wie dieser Betrieb“ markierten. null, wenn er nicht zum Anlegen vorgemerkt ist.
 */
export function anlageZeilen(
  schluessel: string,
  rows: SchuelerBetriebImportRow[],
  kataloge: SchuelerBetriebKataloge,
): SchuelerBetriebImportRow[] | null {
  const eigene: SchuelerBetriebImportRow[] = []
  const weitere: SchuelerBetriebImportRow[] = []
  let vorgemerkt = false
  for (const row of rows) {
    if (row._sent) continue
    const treffer = findeBetrieb(row, kataloge)
    if (treffer.art !== 'entscheiden') continue
    const e = row._entscheidung?.schluessel === treffer.schluessel ? row._entscheidung.wahl : null
    if (treffer.schluessel === schluessel) {
      eigene.push(row)
      if (e?.typ === 'anlegen') vorgemerkt = true
    } else if (e?.typ === 'wie' && e.schluessel === schluessel) weitere.push(row)
  }
  return vorgemerkt ? [...eigene, ...weitere] : null
}

/** Gründe, aus denen ein Betrieb mit diesen Angaben nicht angelegt werden kann */
export function anlageFehler(angaben: BetriebAngaben, kataloge: SchuelerBetriebKataloge): string[] {
  const fehler: string[] = []
  for (const { feld, label } of ANGABEN) {
    const max = (BETRIEB_MAX_LAENGEN as Partial<Record<keyof BetriebAngaben, number>>)[feld]
    if (max && angaben[feld].length > max) fehler.push(`${label} ist länger als ${max} Zeichen`)
  }
  const { plz, ort } = angaben
  if ((plz || ort) && (!plz || !ort)) fehler.push('PLZ und Ort müssen zusammen angegeben werden')
  else if (plz && resolveWohnortId(kataloge.orte, plz, ort) === null) fehler.push(`„${plz} ${ort}“ steht nicht im Ortskatalog`)
  return fehler
}

/** Erlaubt sind „Name“, „Rufname Name“ und „Name, Rufname“, jeweils auch mit Anrede davor */
function passendeAnsprechpartner(wert: string, liste: AnsprechpartnerDetails[]): AnsprechpartnerDetails[] {
  const form = (v: string) => norm(v).replace(/^(herrn?|frau)\s+/, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ')
  const gesucht = form(wert)
  const mitVorname = liste.filter(a => a.name && a.rufname
    && [`${a.rufname} ${a.name}`, `${a.name}, ${a.rufname}`].some(v => form(v) === gesucht))
  return mitVorname.length > 0 ? mitVorname : liste.filter(a => form(a.name ?? '') === gesucht)
}

function istDatum(wert: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(wert)) return false
  const datum = new Date(`${wert}T00:00:00Z`)
  return !Number.isNaN(datum.getTime()) && datum.toISOString().startsWith(wert)
}

/**
 * Prüft eine Zeile. Setzt row._neuerBetrieb. Ein zum Anlegen vorgemerkter Betrieb steht als „neuerBetrieb“
 * in den Daten, weil seine ID erst beim Senden entsteht. offene: alle Zeilen der Datei.
 */
export function pruefeSchuelerBetrieb(
  row: SchuelerBetriebImportRow,
  kataloge: SchuelerBetriebKataloge,
  offene: SchuelerBetriebImportRow[],
): { daten: ImportDaten; fehler: FeldFehler[] } {
  const daten: ImportDaten = {}
  const fehler: FeldFehler[] = []
  const melde = (feld: string, text: string) => fehler.push({ feld, text })

  row._neuerBetrieb = null
  let idBetrieb: number | null = null
  const treffer = findeBetrieb(row, kataloge)
  if (treffer.art === 'fehler') fehler.push(treffer.fehler)
  else if (treffer.art === 'vorhanden') idBetrieb = treffer.id
  else {
    row._neuerBetrieb = treffer.schluessel
    const wahl = row._entscheidung?.schluessel === treffer.schluessel ? row._entscheidung.wahl : null
    const ziel = wahl?.typ === 'anlegen' ? treffer.schluessel : wahl?.typ === 'wie' ? wahl.schluessel : null
    const zeilen = ziel === null ? null : anlageZeilen(ziel, offene, kataloge)
    if (wahl?.typ === 'zuordnen' && kataloge.betriebVerzeichnis.nachId.has(wahl.id)) idBetrieb = wahl.id
    else if (ziel !== null && zeilen && treffer.idGleicherName === null) {
      const probleme = anlageFehler(fasseAngabenZusammen(zeilen).angaben, kataloge)
      if (probleme.length > 0) melde('betrieb', `Neuer Betrieb kann nicht angelegt werden: ${probleme.join(', ')}`)
      daten.neuerBetrieb = ziel
    } else if (treffer.idGleicherName !== null) {
      melde('plz', `Der Betrieb „${row.betrieb.trim()}“ hat im Katalog eine andere PLZ – bitte über „Prüfen“ entscheiden`)
    } else melde('betrieb', `Unbekannter Betrieb „${row.betrieb.trim()}“ – bitte über „Prüfen“ entscheiden`)
  }
  if (idBetrieb !== null) daten.idBetrieb = idBetrieb

  const partner = row.ansprechpartner.trim()
  if (partner && daten.neuerBetrieb !== undefined) {
    melde('ansprechpartner', 'Ein neuer Betrieb hat noch keine Ansprechpartner – bitte das Feld leeren')
  } else if (partner && idBetrieb !== null) {
    const liste = passendeAnsprechpartner(partner, kataloge.betriebe.find(b => b.id === idBetrieb)?.ansprechpartner ?? [])
    if (liste.length === 1) daten.idAnsprechpartner = liste[0].id
    else melde('ansprechpartner', `Ansprechpartner „${partner}“ ist ${liste.length ? 'beim Betrieb nicht eindeutig' : 'beim Betrieb nicht vorhanden'}`)
  }

  const kuerzel = row.betreuungslehrer.trim()
  if (kuerzel) {
    const id = kataloge.lehrer.get(norm(kuerzel))
    if (id === undefined) melde('betreuungslehrer', `Lehrkraft mit dem Kürzel „${kuerzel}“ nicht gefunden`)
    else daten.idBetreuungslehrer = id
  }

  const art = row.beschaeftigungsart.trim()
  if (art && !kataloge.beschaeftigungsarten) {
    melde('beschaeftigungsart', 'Der Katalog der Beschäftigungsarten konnte nicht geladen werden')
  } else if (art && kataloge.beschaeftigungsarten) {
    const eintrag = resolveKatalogEintrag(kataloge.beschaeftigungsarten, '', art, 'Beschäftigungsart', { id: 'beschaeftigungsart', name: 'beschaeftigungsart' })
    if ('id' in eintrag) daten.idBeschaeftigungsart = eintrag.id
    else fehler.push(eintrag)
  }

  const ausbilder = row.nameAusbilder.trim()
  if (ausbilder.length > AUSBILDER_MAX_LAENGE) melde('nameAusbilder', `Ausbilder ist länger als ${AUSBILDER_MAX_LAENGE} Zeichen`)
  else if (ausbilder) daten.nameAusbilder = ausbilder

  for (const [feld, label] of [['vertragsbeginn', 'Vertragsbeginn'], ['vertragsende', 'Vertragsende']] as const) {
    const wert = row[feld].trim()
    if (!wert) continue
    if (istDatum(wert)) daten[feld] = wert
    else melde(feld, `${label} „${wert}“ ist kein gültiges Datum`)
  }
  if (daten.vertragsbeginn && daten.vertragsende && daten.vertragsende < daten.vertragsbeginn) {
    melde('vertragsende', 'Vertragsende liegt vor dem Vertragsbeginn')
  }

  for (const [feld, label] of [['istPraktikum', 'Praktikum'], ['erhaeltAnschreiben', 'Erhält Anschreiben']] as const) {
    for (const text of jaNeinFehler([[row[feld], label]])) melde(feld, text)
    const wert = parseJaNein(row[feld])
    if (wert !== null) daten[feld] = wert
  }

  return { daten, fehler }
}
