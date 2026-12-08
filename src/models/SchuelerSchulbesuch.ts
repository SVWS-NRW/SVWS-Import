import { parseJaNein } from '@/utils/jaNein'
import { type HerkunftKataloge, herkunftZiel, resolveHerkunftId, schuljahrZuDatum } from './Herkunft'

export interface SchuelerSchulbesuchImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  _schuelerId: number | null
  _lookupStatus: 'pending' | 'ok' | 'not_found' | 'ambiguous'
  _vorherigeSchuleStatus: 'empty' | 'found' | 'new'
  _aufnehmendeSchuleStatus: 'empty' | 'found' | 'new'
  _vorigeEntlassJahrgangStatus: 'empty' | 'valid' | 'invalid_kuerzel' | 'invalid_for_schulform'
  _vorigeEntlassgrundStatus: 'empty' | 'valid' | 'invalid'
  _entlassungGrundStatus: 'empty' | 'valid' | 'invalid'
  _entlassJahrgangStatus: 'empty' | 'valid' | 'invalid'
  _hoechsterAbschlussStatus: 'empty' | 'valid' | 'invalid'
  _entlassAbschlussStatus: 'empty' | 'valid' | 'invalid'
  _herkunftStatus: 'empty' | 'sonstige' | 'schulform' | 'abgeleitet' | 'invalid'
  _versetzungStatus: 'empty' | 'valid' | 'invalid'
  _uebergangsempfehlungStatus: 'empty' | 'valid' | 'invalid'
  _kindergartenStatus: 'empty' | 'found' | 'new' | 'invalid_schulform'
  // Identifikation / Suchschlüssel
  nachname: string
  vorname: string
  geburtsdatum: string
  // Vorige Schule
  vorherigeSchule: string
  /** Ziel abhängig von der vorherigen Schule, siehe herkunftZiel */
  vorigeAllgHerkunft: string
  vorigeEntlassdatum: string
  vorigeEntlassjahrgang: string
  vorigeArtLetzteVersetzung: string
  vorigeEntlassgrundID: string
  vorigeBemerkung: string
  vorigeAbschlussartID: string
  /** Wird nicht übertragen: die API hat seit SVWS 1.5.1 kein Feld dafür */
  vorigeAbschlussartBerufsbildend: string
  schluesselHoechsterSchulabschluss: string
  // Entlassung von dieser Schule
  entlassungDatum: string
  entlassjahrgang: string
  entlassungGrundID: string
  entlassungAbschlussartID: string
  // Aufnehmende Schule
  aufnehmendeSchule: string
  aufnehmendWechseldatum: string
  aufnehmendBestaetigt: string
  // Grundschule
  grundschuleEinschulungsjahr: string
  grundschuleEinschulungsartID: string
  idGrundschuleJahreEingangsphase: string
  kuerzelGrundschuleUebergangsempfehlung: string
  // Sekundarstufe
  sekIWechsel: string
  sekIErsteSchulform: string
  sekIIWechsel: string
  // Kindergarten
  idDauerKindergartenbesuch: string
  kindergartenBezeichnung: string
  // Sprachförderung
  verpflichtungSprachfoerderkurs: string
  teilnahmeSprachfoerderkurs: string
}

function parseId(raw: string): number | null {
  if (!raw.trim()) return null
  const n = parseInt(raw.trim(), 10)
  return isNaN(n) ? null : n
}

/** Entlassgründe der Schule: IDs und Bezeichnung (kleingeschrieben) → ID */
export interface EntlassgrundKatalog {
  ids: Set<number>
  nachBezeichnung: Map<string, number>
}

/**
 * ID zu einer Angabe in der Spalte Entlassgrund: Zahl = ID, sonst Bezeichnung.
 * Ist der Katalog leer (nicht ladbar), entscheidet bei Zahlen der Server.
 */
export function findeEntlassgrundId(raw: string, katalog: EntlassgrundKatalog): number | null {
  const wert = raw.trim()
  const name = katalog.nachBezeichnung.get(wert.toLowerCase())
  if (name !== undefined) return name
  if (!/^\d+$/.test(wert)) return null
  const id = Number(wert)
  return katalog.ids.size === 0 || katalog.ids.has(id) ? id : null
}

export interface Abschluss {
  allgemeinbildend: string
  berufsbildend: string | null
}

/**
 * Zerlegt einen kombinierten Abschlussschlüssel wie „3D“ oder „D“: Die Ziffer ist der berufsbildende,
 * der Buchstabe der allgemeinbildende Abschluss. Eine Ziffer allein ist nicht zulässig, weil der
 * Server den berufsbildenden Abschluss nur zusammen mit einem allgemeinbildenden speichert.
 */
export function parseAbschluss(raw: string): Abschluss | null {
  const treffer = /^(\d)?([A-Z])$/.exec(raw.trim().toUpperCase())
  return treffer ? { allgemeinbildend: treffer[2], berufsbildend: treffer[1] ?? null } : null
}

export interface HerkunftErgebnis {
  patch: Record<string, unknown>
  fehler: string[]
  herkunftStatus: SchuelerSchulbesuchImportRow['_herkunftStatus']
  versetzungStatus: SchuelerSchulbesuchImportRow['_versetzungStatus']
}

/** Löst Herkunft und Versetzungsart gegen die Kataloge des Entlassschuljahres auf */
export function loeseHerkunftAuf(row: SchuelerSchulbesuchImportRow, kataloge: HerkunftKataloge): HerkunftErgebnis {
  const ergebnis: HerkunftErgebnis = { patch: {}, fehler: [], herkunftStatus: 'empty', versetzungStatus: 'empty' }
  const schuljahr = schuljahrZuDatum(row.vorigeEntlassdatum ?? '')

  const herkunft = row.vorigeAllgHerkunft?.trim()
  if (herkunft) {
    const ziel = herkunftZiel(row.vorherigeSchule ?? '')
    if (ziel === 'abgeleitet') {
      ergebnis.herkunftStatus = 'abgeleitet'
    } else {
      const sonstige = ziel === 'sonstige'
      const id = resolveHerkunftId(sonstige ? kataloge.herkunftSonstige : kataloge.herkunftSchulform, herkunft, schuljahr)
      if (id === null) {
        ergebnis.herkunftStatus = 'invalid'
        ergebnis.fehler.push(sonstige
          ? `Herkunft "${herkunft}" ist kein gültiger Wert für einen Schüler ohne vorherige Schule`
          : `Herkunft "${herkunft}" ist keine gültige Schulform für eine sonstige Schule`)
      } else {
        ergebnis.herkunftStatus = ziel
        ergebnis.patch[sonstige ? 'idHerkunftSonstigeVorherigeSchule' : 'idHerkunftSchulformVorherigeSchule'] = id
      }
    }
  }

  const versetzung = row.vorigeArtLetzteVersetzung?.trim()
  if (versetzung) {
    const id = resolveHerkunftId(kataloge.herkunftsarten, versetzung, schuljahr)
    if (id === null) {
      ergebnis.versetzungStatus = 'invalid'
      ergebnis.fehler.push(`Versetzungsart "${versetzung}" ist unbekannt oder mehrdeutig`)
    } else {
      ergebnis.versetzungStatus = 'valid'
      // Die API erwartet die Katalog-ID als Text
      ergebnis.patch.idHerkunftsartVersetzungVorherigeSchule = String(id)
    }
  }

  return ergebnis
}

export function schulbesuchImportToApiPatch(row: SchuelerSchulbesuchImportRow): Record<string, unknown> {
  const patch: Record<string, unknown> = {}
  const str = (v: string) => v.trim()

  // Vorige Schule — idVorherigeSchule wird vom Store nach Schulnummer-Auflösung injiziert
  // vorigeAllgHerkunft und vorigeArtLetzteVersetzung — werden im Store gegen die Kataloge aufgelöst
  if (str(row.vorigeEntlassdatum))            patch.entlassdatumVorherigeSchule                          = str(row.vorigeEntlassdatum)
  if (str(row.vorigeEntlassjahrgang))         patch.kuerzelEntlassjahrgangVorherigeSchule                = str(row.vorigeEntlassjahrgang)
  // idEntlassgrundVorherigeSchule und idEntlassgrundDieseSchule — der Store löst ID oder Bezeichnung auf
  if (str(row.vorigeBemerkung))               patch.bemerkungVorherigeSchule                             = str(row.vorigeBemerkung)
  if (str(row.vorigeAbschlussartID))                patch.schluesselAbschlussartAllgemeinbildendVorherigeSchule = str(row.vorigeAbschlussartID)

  // Entlassung von dieser Schule
  if (str(row.entlassungDatum))               patch.entlassdatumDieseSchule               = str(row.entlassungDatum)
  // idEntlassjahrgangDieseSchule — Kürzel wird im Store per schulJahrgaengeMap in DB-ID aufgelöst
  // Höchster Abschluss an dieser Schule — beide CSV-Spalten meinen denselben Wert
  const abschluss = parseAbschluss(row.schluesselHoechsterSchulabschluss) ?? parseAbschluss(row.entlassungAbschlussartID)
  if (abschluss) {
    patch.schluesselAbschlussartAllgemeinbildendDieseSchule = abschluss.allgemeinbildend
    // Ohne Ziffer bleibt der gespeicherte berufsbildende Abschluss erhalten
    if (abschluss.berufsbildend) patch.schluesselAbschlussartBerufsbildendDieseSchule = abschluss.berufsbildend
  }

  // Aufnehmende Schule — idAufnehmendeSchule wird im Store per Schulnummer aufgelöst
  if (str(row.aufnehmendWechseldatum))        patch.wechseldatumAufnehmendeSchule         = str(row.aufnehmendWechseldatum)
  const bestaetigt = parseJaNein(row.aufnehmendBestaetigt)
  if (bestaetigt !== null)                    patch.wechselBestaetigtAufnehmendeSchule    = bestaetigt

  // Grundschule
  const gsJahr = parseId(row.grundschuleEinschulungsjahr)
  if (gsJahr !== null)                        patch.einschulungsjahrGrundschule           = gsJahr
  const gsArt = parseId(row.grundschuleEinschulungsartID)
  if (gsArt !== null)                         patch.idEinschulungsartGrundschule          = gsArt
  const gsPhase = parseId(row.idGrundschuleJahreEingangsphase)
  if (gsPhase !== null)                       patch.idEingangsphaseGrundschule            = gsPhase
  // idUebergangsempfehlungGrundschule — Kürzel wird im Store per uebergangsempfehlungMap in DB-ID aufgelöst

  // Sekundarstufe
  const sekI = parseId(row.sekIWechsel)
  if (sekI !== null)                          patch.wechseljahrSekI                       = sekI
  if (str(row.sekIErsteSchulform))            patch.kuerzelErsteSchulformSek1             = str(row.sekIErsteSchulform)
  const sekII = parseId(row.sekIIWechsel)
  if (sekII !== null)                         patch.wechseljahrSekII                      = sekII

  // Kindergarten — idKindergarten wird im Store per Bezeichnung aufgelöst/angelegt
  const idDauerKg = parseId(row.idDauerKindergartenbesuch)
  if (idDauerKg !== null)                     patch.idDauerKindergartenbesuch             = idDauerKg

  // Sprachförderung
  const verpfl = parseJaNein(row.verpflichtungSprachfoerderkurs)
  if (verpfl !== null)                        patch.verpflichtungSprachfoerderkurs        = verpfl
  const teiln = parseJaNein(row.teilnahmeSprachfoerderkurs)
  if (teiln !== null)                         patch.teilnahmeSprachfoerderkurs            = teiln

  return patch
}
