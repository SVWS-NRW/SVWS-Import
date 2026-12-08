import Papa from 'papaparse'
import { csvFach, csvKopf, delphiFach, delphiKopf, normalisiereAbiturNote } from '@/utils/abiturDaten'
import { type SchuelerImportRow } from '@/models/Schueler'
import { type LehrerImportRow } from '@/models/Lehrer'
import { type KlasseImportRow } from '@/models/Klassen'
import { type JahrgangImportRow } from '@/models/Jahrgaenge'
import { type FachImportRow } from '@/models/Faecher'
import { type FloskelImportRow } from '@/models/Floskel'
import type { BetriebImportRow, AnsprechpartnerImportRow } from '@/models/Betriebe'
import type { OrtsteilImportRow } from '@/models/Ortsteile'
import { ortSchluessel, KFZ_KENNZEICHEN_NRW, type OrtImportRow } from '@/models/Orte'
import { PERSONALDATEN_FELDER } from '@/models/PersonImport'
import type { AnkreuzkompetenzImportRow } from '@/models/Ankreuzkompetenz'
import { generateId } from './idHelper'
import { parseJaNein } from './jaNein'

// Normalisiert Spaltennamen: Leerzeichen/Groß-Klein entfernen
function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[\s_-]/g, '')
}

// Alle bekannten (normalisierten) Alias-Spaltennamen für Schüler-Imports
export const SCHUELER_KNOWN_KEYS = new Set([
  // schuelerId (optional, z. B. aus dem Schülerexport)
  'schuelerid', 'schülerid', 'idschueler', 'idschüler',
  // nachname
  'nachname', 'name', 'familienname', 'lastname',
  // vorname
  'vorname', 'firstname', 'rufname',
  // alleVornamen
  'allevornamen', 'vornamen',
  // geburtsname
  'geburtsname', 'mädchenname', 'maidenname',
  // geburtsort / geburtsland
  'geburtsort', 'birthplace',
  'geburtsland', 'birthcountry',
  // geschlecht
  'geschlecht', 'gender', 'sex',
  // geburtsdatum
  'geburtsdatum', 'geburtstag', 'birthdate', 'birthday', 'geb.datum', 'geb',
  // staatsangehörigkeit
  '1.staatsang.', '1staatsang.', 'staatsangehoerigkeit', 'staatsangehörigkeit', 'nationalität', 'nationality', 'staatsang',
  '2.staatsang.', '2staatsang.', 'staatsangehoerigkeit2', 'zweitestaatsangehoerigkeit',
  // religion
  'konfession', 'religion', 'religionszugehörigkeit', 'religionszugehoerigkeit',
  'statistikkrzkonfession', 'statistikkrizkonfession', 'religionskuerzel', 'konfessionskuerzel',
  'druckekonfession', 'konfessionaufzeugnisse', 'druckekonfessionaufzeugnisse',
  'religionanmeldung', 'konfessionsanmeldung',
  'religionabmeldung', 'konfessionsabmeldung',
  // migration / herkunft
  'migrationshintergrund', 'hatmigrationshintergrund',
  'zuzugsjahr', 'einwanderungsjahr',
  'verkehrssprache', 'familiensprache', 'muttersprache', 'verkehrssprachefamilie',
  'geburtslandvater',
  'geburtslandmutter',
  // adresse
  'straße', 'strasse', 'strassenname', 'street', 'adresse', 'wohnstraße', 'strae',
  'hausnummer', 'hnr', 'hausnr',
  'hausnummernzusatz', 'hausnrz', 'adresszusatz',
  'plz', 'postleitzahl', 'postalcode', 'zip',
  'ort', 'wohnort', 'stadt', 'city',
  'ortsteil', 'stadtteil',
  // kontakt
  'telefon', 'tel', 'phone', 'telefonnummer',
  'telefonmobil', 'mobiltelefon', 'handy', 'mobil', 'mobile',
  'email', 'mail', 'emailadresse',
  'emailschule', 'schulmail',
  // schulbezogen
  'status',
  'externeschulnr', 'schulnummer', 'schulnr',
  'beruf', 'profession',
  'anmeldedatum', 'anmeldung',
  'aufnahmedatum', 'aufnahme', 'einschulung',
  'beginnbildungsgang',
  'dauerbildungsgang',
  'klasse', 'class', 'klassenbezeichnung', 'lerngruppe',
  'jahrgang', 'jahrgangsstufe', 'stufe', 'grade', 'jg', 'jgst',
  'schulgliederung', 'gliederung', 'bildungsgang', 'track',
  // sonstiges
  'masernimpfnachweis', 'masernimpfung', 'hatmasernimpfnachweis',
  'keineauskunft', 'keineauskunftandritte', 'auskunftsperre',
  'schuelerbafoeg', 'bafoeg', 'erhaeltschuelerbafoeg',
  'meisterbafoeg', 'erhaeltmeisterbafoeg',
])

function buildLookup(record: Record<string, string>): Map<string, string> {
  const map = new Map<string, string>()
  for (const [k, v] of Object.entries(record)) {
    map.set(normalizeKey(k), v ?? '')
  }
  return map
}

function get(map: Map<string, string>, ...keys: string[]): string {
  for (const k of keys) {
    const v = map.get(normalizeKey(k))
    if (v !== undefined) return v
  }
  return ''
}

/**
 * Trennt einen kombinierten Straßen-String (z.B. "Altgrabauer Straße 227")
 * in Straßenname und Hausnummer auf.
 * Gibt ["Altgrabauer Straße", "227"] zurück.
 * Wenn keine Hausnummer erkennbar ist: ["Altgrabauer Straße", ""].
 */
export function splitStrasseHausnummer(combined: string): [string, string] {
  const trimmed = combined.trim()
  if (!trimmed) return ['', '']
  const match = trimmed.match(/^(.*)\s+(\d+[a-zA-Z0-9/\-]*)$/)
  if (match) return [match[1].trim(), match[2].trim()]
  return [trimmed, '']
}

export async function parseSchuelerCsv(file: File): Promise<{ rows: SchuelerImportRow[]; unmappedHeaders: string[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: SchuelerImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          const row: SchuelerImportRow = {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            _rawData: record,
            schuelerId:                  get(m, 'schuelerid', 'schülerid', 'idschueler', 'idschüler'),
            // Personaldaten
            nachname:                    get(m, 'nachname', 'name', 'familienname', 'last name', 'lastname'),
            vorname:                     get(m, 'vorname', 'firstname', 'first name', 'rufname'),
            alleVornamen:                get(m, 'allevornamen', 'vornamen', 'alle vornamen'),
            geburtsname:                 get(m, 'geburtsname', 'mädchenname', 'maiden name'),
            geburtsort:                  get(m, 'geburtsort', 'birthplace'),
            geburtsland:                 get(m, 'geburtsland', 'birthcountry'),
            geschlecht:                  get(m, 'geschlecht', 'gender', 'sex'),
            geburtsdatum:                normalisiereDatum(get(m, 'geburtsdatum', 'geburtstag', 'birthdate', 'birthday', 'geb.datum', 'geb')),
            staatsangehoerigkeitID:      get(m, '1.staatsang.', 'staatsangehoerigkeit', 'staatsangehörigkeit', 'nationalität', 'nationality', 'staatsang'),
            staatsangehoerigkeit2ID:     get(m, '2.staatsang.', 'staatsangehoerigkeit2', 'zweitestaatsangehoerigkeit'),
            religionID:                  get(m, 'konfession', 'religion', 'religionszugehörigkeit', 'religionszugehoerigkeit'),
            religionKuerzel:             get(m, 'statistikkrzkonfession', 'statistikkrizkonfession', 'religionskuerzel', 'konfessionskuerzel'),
            druckeKonfessionAufZeugnisse: get(m, 'druckekonfession', 'konfessionaufzeugnisse', 'drucke konfession auf zeugnisse'),
            religionanmeldung:           normalisiereDatum(get(m, 'religionanmeldung', 'konfessionsanmeldung')),
            religionabmeldung:           normalisiereDatum(get(m, 'religionabmeldung', 'konfessionsabmeldung')),
            // Herkunft / Migration
            hatMigrationshintergrund:    get(m, 'migrationshintergrund', 'hatmigrationshintergrund'),
            zuzugsjahr:                  get(m, 'zuzugsjahr', 'einwanderungsjahr'),
            verkehrspracheFamilie:       get(m, 'verkehrssprache', 'familiensprache', 'muttersprache', 'verkehrssprache familie'),
            geburtslandVater:            get(m, 'geburtslandvater', 'geburtsland vater'),
            geburtslandMutter:           get(m, 'geburtslandmutter', 'geburtsland mutter'),
            // Adresse
            ...(() => {
              const strasseRaw = get(m, 'straße', 'strasse', 'strassenname', 'street', 'adresse', 'wohnstraße', 'strae')
              const explicitHnr = get(m, 'hausnummer', 'hnr', 'hausnr')
              const [strassenname, hausnummer] = explicitHnr ? [strasseRaw, explicitHnr] : splitStrasseHausnummer(strasseRaw)
              return { strassenname, hausnummer }
            })(),
            hausnummerZusatz:            get(m, 'hausnummernzusatz', 'hausnrz', 'adresszusatz'),
            plz:                         get(m, 'plz', 'postleitzahl', 'postal code', 'zip'),
            ort:                         get(m, 'ort', 'wohnort', 'stadt', 'city'),
            ortsteil:                    get(m, 'ortsteil', 'stadtteil'),
            // Kontakt
            telefon:                     get(m, 'telefon', 'tel', 'phone', 'telefonnummer'),
            telefonMobil:                get(m, 'telefonmobil', 'mobiltelefon', 'handy', 'mobil', 'mobile'),
            email:                       get(m, 'email', 'e-mail', 'mail', 'emailadresse'),
            emailSchule:                 get(m, 'emailschule', 'schulmail', 'school email'),
            // Schulbezogen
            status:                      get(m, 'status'),
            externeSchulNr:              get(m, 'externeschulnr', 'schulnummer', 'schulnr'),
            beruf:                       get(m, 'beruf', 'profession'),
            anmeldedatum:                normalisiereDatum(get(m, 'anmeldedatum', 'anmeldung')),
            aufnahmedatum:               normalisiereDatum(get(m, 'aufnahmedatum', 'aufnahme', 'einschulung')),
            beginnBildungsgang:          normalisiereDatum(get(m, 'beginnbildungsgang', 'beginn bildungsgang')),
            dauerBildungsgang:           get(m, 'dauerbildungsgang', 'dauer bildungsgang'),
            klasse:                      get(m, 'klasse', 'class', 'klassenbezeichnung', 'lerngruppe'),
            jahrgang:                    get(m, 'jahrgang', 'jahrgangsstufe', 'stufe', 'grade', 'jg', 'jgst'),
            schulgliederung:             get(m, 'schulgliederung', 'gliederung', 'bildungsgang', 'track'),
            // Sonstiges
            hatMasernimpfnachweis:       get(m, 'masernimpfnachweis', 'masernimpfung', 'hatmasernimpfnachweis'),
            keineAuskunftAnDritte:       get(m, 'keineauskunft', 'keineauskunftandritte', 'auskunftsperre'),
            erhaeltSchuelerBAFOEG:       get(m, 'schuelerbafoeg', 'bafoeg', 'erhaeltschuelerbafoeg'),
            erhaeltMeisterBAFOEG:        get(m, 'meisterbafoeg', 'erhaeltmeisterbafoeg'),
          }
          return row
        })
        const allHeaders = (results.meta.fields ?? [])
        const unmappedHeaders = allHeaders.filter(h => !SCHUELER_KNOWN_KEYS.has(normalizeKey(h)))
        resolve({ rows, unmappedHeaders })
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export const LEHRER_KNOWN_KEYS = new Set([
  'kuerzel', 'kürzel', 'abbreviation', 'internkrz', 'kurzzeichen', 'kz',
  'nachname', 'name', 'familienname',
  'vorname', 'firstname',
  'personaltyp', 'typ', 'type',
  'anrede', 'salutation',
  'titel', 'title',
  'amtsbezeichnung', 'amtsbez', 'bezeichnung',
  'geburtsdatum', 'geburtstag', 'birthdate',
  'geschlecht', 'gender',
  '1.staatsang.', 'staatsangehoerigkeitid', 'staatsangehoerigkeit', 'staatsangehörigkeit', 'nationalität', 'nationality', 'staatsang',
  'dienstl.email', 'dienstlemail', 'emaildienstlich', 'dienstlicheemail', 'dienstemail',
  'email', 'e-mail', 'mail', 'emailadresse',
  'emailprivat', 'privateemail', 'mailprivat', 'emailprivate',
  'tel.festnetz', 'telfestnetz', 'telefon', 'phone', 'tel', 'festnetz',
  'telefonmobil', 'mobiltelefon', 'handy', 'mobil', 'mobile', 'tel.mobil',
  'istsichtbar', 'sichtbar', 'visible',
  'istrelevantfuerstatistik', 'statistik', 'relevantfuerstatistik',
  'straße', 'strasse', 'strassenname', 'street', 'adresse',
  'hausnummer', 'hnr', 'hausnr',
  'hausnummerzusatz', 'hausnrz', 'adresszusatz',
  'plz', 'postleitzahl', 'zip',
  'ort', 'wohnort', 'stadt', 'city',
])

export async function parseLehrerCsv(file: File): Promise<{ rows: LehrerImportRow[]; unmappedHeaders: string[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: LehrerImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          const strasseRaw = get(m, 'straße', 'strasse', 'strassenname', 'street', 'adresse')
          const explicitHnr = get(m, 'hausnummer', 'hnr', 'hausnr')
          const [strassenname, hausnummer] = explicitHnr
            ? [strasseRaw, explicitHnr]
            : splitStrasseHausnummer(strasseRaw)
          const rawData: Record<string, string> = {}
          for (const [k, v] of Object.entries(record)) rawData[k] = v ?? ''
          const row: LehrerImportRow = {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            _rawData: rawData,
            kuerzel: get(m, 'kuerzel', 'abbreviation', 'kürzel', 'internkrz', 'kurzzeichen', 'kz'),
            nachname: get(m, 'nachname', 'name', 'familienname'),
            vorname: get(m, 'vorname', 'firstname'),
            personalTyp: get(m, 'personaltyp', 'typ', 'type') || 'LEHRKRAFT',
            anrede: get(m, 'anrede', 'salutation'),
            titel: get(m, 'titel', 'title'),
            amtsbezeichnung: get(m, 'amtsbezeichnung', 'amtsbez'),
            geburtsdatum: normalisiereDatum(get(m, 'geburtsdatum', 'geburtstag', 'birthdate')),
            geschlecht: get(m, 'geschlecht', 'gender'),
            staatsangehoerigkeitID: get(m, 'staatsangehoerigkeitID', '1.staatsang.', 'staatsangehoerigkeit', 'staatsangehörigkeit', 'nationalität', 'nationality', 'staatsang'),
            emailDienstlich: get(m, 'dienstl.email', 'dienstlemail', 'emaildienstlich', 'dienstlicheemail', 'dienstemail', 'email', 'e-mail', 'mail', 'emailadresse'),
            emailPrivat: get(m, 'emailprivat', 'privateemail', 'mailprivat', 'emailprivate'),
            telefon: get(m, 'tel.festnetz', 'telfestnetz', 'telefon', 'phone', 'tel', 'festnetz'),
            telefonMobil: get(m, 'telefonmobil', 'mobiltelefon', 'handy', 'mobil', 'mobile', 'tel.mobil'),
            istSichtbar: get(m, 'istsichtbar', 'sichtbar', 'visible'),
            istRelevantFuerStatistik: get(m, 'istrelevantfuerstatistik', 'statistik', 'relevantfuerstatistik', 'statistikrelevant', 'statistik-relevant'),
            strassenname,
            hausnummer,
            hausnummerZusatz: get(m, 'hausnummerzusatz', 'hausnrz', 'adresszusatz'),
            plz: get(m, 'plz', 'postleitzahl', 'zip'),
            ort: get(m, 'ort', 'wohnort', 'stadt', 'city'),
          }
          return row
        })
        const allHeaders = results.meta.fields ?? []
        const unmappedHeaders = allHeaders.filter(h => !LEHRER_KNOWN_KEYS.has(normalizeKey(h)))
        resolve({ rows, unmappedHeaders })
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export async function parseKlassenCsv(file: File): Promise<KlasseImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: KlasseImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          const row: KlasseImportRow = {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            kuerzel:          get(m, 'internbez', 'kuerzel', 'kürzel', 'bezeichnung'),
            kuerzelStatistik: get(m, 'statistikbez', 'kuerzelstatistik', 'statistikbezeichnung'),
            beschreibung:     get(m, 'sonstigebez', 'beschreibung', 'sonstigebezeichnung'),
            jahrgang:         get(m, 'jahrgang', 'jahrgangsstufe', 'jg'),
            idJahrgang:       null,
            folgeklasse:      get(m, 'folgeklasse'),
            klassenlehrer:    get(m, 'klassenlehrer', 'klassenlehrkraft', 'kl'),
            idKlassenlehrer:  null,
            orgForm:          get(m, 'orgform', 'organisationsform'),
            klassenart:       get(m, 'klassenart'),
            gliederung:       get(m, 'gliederung'),
            fachklasse:       get(m, 'fachklasse'),
            parallelitaet:    get(m, 'parallelitaet', 'parallelität'),
            sortierung:       get(m, 'sortierung'),
            teilstandort:     get(m, 'teilstandort'),
            noteneingabeGesperrt:         get(m, 'noteneingabegesperrt'),
            verwendungAnkreuzkompetenzen: get(m, 'verwendungankreuzkompetenzen'),
            beginnSommersemester:         get(m, 'beginnsommersemester'),
            jahr:             get(m, 'jahr', 'schuljahr'),
            abschnitt:        get(m, 'abschnitt'),
          }
          return row
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export async function parseJahrgaengeCsv(file: File): Promise<JahrgangImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: JahrgangImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          return {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            kuerzel:                get(m, 'internkrz', 'kuerzel', 'kürzel', 'jahrgang', 'jg'),
            kurzbezeichnung:        get(m, 'kurzbezeichnung'),
            kuerzelStatistik:       get(m, 'statistikkrz', 'kuerzelstatistik', 'statistikkuerzel'),
            bezeichnung:            get(m, 'bezeichnung', 'beschreibung', 'name'),
            sortierung:             get(m, 'sortierung'),
            kuerzelSchulgliederung: get(m, 'kuerzelschulgliederung', 'schulgliederung', 'gliederung'),
            istSichtbar:            get(m, 'istsichtbar', 'sichtbar'),
            anzahlRestabschnitte:   get(m, 'anzahlrestabschnitte', 'restabschnitte'),
            idBildungsstufe:        get(m, 'idbildungsstufe'),
            idFolgejahrgang:        get(m, 'idfolgejahrgang'),
            gueltigVon:             get(m, 'gueltigvon'),
            gueltigBis:             get(m, 'gueltigbis'),
          }
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export async function parseFaecherCsv(file: File): Promise<FachImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: FachImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          const row: FachImportRow = {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            kuerzel:          get(m, 'internkrz', 'kuerzel', 'kürzel', 'fach'),
            kuerzelStatistik: get(m, 'statistikkrz', 'kuerzelstatistik', 'statistikkuerzel'),
            bezeichnung:      get(m, 'bezeichnung', 'beschreibung', 'fachbezeichnung', 'name'),
          }
          for (const [key, value] of Object.entries(record)) {
            row[key] = value ?? ''
          }
          return row
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export async function parseFloskelCsv(file: File): Promise<FloskelImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: FloskelImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          return {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            kuerzel:         get(m, 'kürzel', 'kuerzel', 'kz'),
            text:            get(m, 'floskeltext', 'text', 'inhalt', 'beschreibung'),
            floskelgruppe:   get(m, 'gruppe', 'floskelgruppe', 'fg'),
            idFloskelgruppe: get(m, 'idfloskelgruppe', 'gruppeid', 'floskelgruppeid'),
            fach:            get(m, 'fach'),
            jahrgang:        get(m, 'jahrgang', 'jg', 'jahrgangsstufe', 'stufe'),
            niveau:          get(m, 'niveau', 'niveaustufe'),
            sortierung:      get(m, 'sortierung', 'sort'),
          }
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export async function parseBetriebeCsv(file: File): Promise<BetriebImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: BetriebImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          return {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            name:                              get(m, 'name', 'name1', 'betrieb', 'betriebsname', 'firma'),
            nameZusatz:                        get(m, 'namezusatz', 'name2', 'zusatz', 'namenszusatz'),
            bemerkungen:                       get(m, 'bemerkungen', 'bemerkung', 'notizen', 'notes'),
            branche:                           get(m, 'branche', 'branchenbezeichnung'),
            strasse:                           get(m, 'strasse', 'straße', 'street', 'strae'),
            hausnummer:                        get(m, 'hausnummer', 'hnr', 'hausnr'),
            hausnummerZusatz:                  get(m, 'hausnummerzusatz', 'hausnrz', 'adresszusatz'),
            plz:                               get(m, 'plz', 'postleitzahl', 'postalcode', 'zip'),
            ort:                               get(m, 'ort', 'wohnort', 'stadt', 'city'),
            telefon1:                          get(m, 'telefon1', 'telefonnr.1', 'telefon', 'tel', 'phone'),
            telefon2:                          get(m, 'telefon2', 'telefonnr.2'),
            fax:                               get(m, 'fax', 'faxnummer'),
            eMail:                             get(m, 'email', 'e-mail', 'mail', 'emailadresse'),
            istAusbildungsbetrieb:             get(m, 'ausbildungsbetrieb', 'istausbildungsbetrieb'),
            istMassnahmentraeger:              get(m, 'massnahmentraeger', 'istmassnahmentraeger', 'maßnahmenträger'),
            belehrungNachISGErforderlich:      get(m, 'belehrungisg', 'belehrungnachisg', 'belehrungnachisgerforderlich', 'isg'),
            erweitertesFuehrungszeugnisErforderlich: get(m, 'erweitertesfuehrungszeugnis', 'erweitertesführungszeugnis', 'fuehrungszeugnis', 'führungszeugnis', 'erwfuehrungszeugnis'),
            bietetPraktikumsplaetzeAn:         get(m, 'praktikumsplaetze', 'praktikumsplätze', 'bietetpraktikumsplaetzean', 'bietetzpraktikumsplaetze', 'bietetzpraktikumsplaetzean'),
          }
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export async function parseAnsprechpartnerCsv(file: File): Promise<AnsprechpartnerImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: AnsprechpartnerImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          return {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            betriebName: get(m, 'betrieb', 'betriebsname', 'firma', 'betriebname'),
            anrede:      get(m, 'anrede', 'salutation', 'title'),
            name:        get(m, 'nachname', 'name', 'familienname'),
            rufname:     get(m, 'vorname', 'rufname', 'firstname'),
            telefon:     get(m, 'telefon', 'tel', 'phone'),
            eMail:       get(m, 'email', 'e-mail', 'mail'),
          }
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export async function parseOrtsteileCsv(file: File): Promise<OrtsteilImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: OrtsteilImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          return {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            ortsteil: get(m, 'ortsteil', 'stadtteil', 'bezeichnung', 'name'),
            plz:      get(m, 'plz', 'postleitzahl', 'postalcode'),
            ort:      get(m, 'ort', 'ortsname', 'stadt', 'city'),
          }
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export interface OrteDateiErgebnis {
  rows: OrtImportRow[]
  /** Gesetzt, wenn die Datei als GeoNames-Postleitzahlen-Dump (z. B. DE.txt) erkannt wurde */
  geonames?: { zeilenGesamt: number; zeilenNrw: number; grosskunden: number }
}

/** GeoNames-Dump: tabgetrennt ohne Kopfzeile, Spalten Land, PLZ, Ort, Land-Name, Land-Kürzel, … */
function istGeonamesZeile(zeile: string): boolean {
  const felder = zeile.split('\t')
  return felder.length >= 9 && /^[A-Z]{2}$/.test(felder[0]) && /^\d{4,5}$/.test(felder[1].trim())
}

function leereOrtZeile(plz: string, ort: string, kreis: string): OrtImportRow {
  return { _id: generateId(), _valid: true, _errors: [], _sent: false, _vorhanden: false, plz, ort, kreis }
}

/**
 * Liest Orte aus einer CSV-Datei mit Kopfzeile (plz, ort, optional kreis) oder direkt
 * aus dem GeoNames-Postleitzahlen-Dump für Deutschland (DE.txt). Aus GeoNames werden
 * nur die Orte in Nordrhein-Westfalen übernommen, je PLZ und Ort einmal.
 *
 * GeoNames führt auch Großkunden-Postleitzahlen (Ämter, Banken, Firmen) mit deren Namen
 * statt eines Ortsnamens. Diese haben keine Koordinatengenauigkeit (Spalte 12 leer) und
 * werden übersprungen. Der Kreis wird aus dem Kreisschlüssel als Kfz-Kennzeichen gesetzt.
 */
export async function parseOrteDatei(file: File): Promise<OrteDateiErgebnis> {
  const text = (await file.text()).replace(/^﻿/, '')
  const ersteZeile = text.split(/\r?\n/, 1)[0] ?? ''

  if (istGeonamesZeile(ersteZeile)) {
    const rows: OrtImportRow[] = []
    const gesehen = new Set<string>()
    let zeilenGesamt = 0
    let grosskunden = 0
    for (const zeile of text.split(/\r?\n/)) {
      if (!zeile.trim()) continue
      zeilenGesamt++
      const f = zeile.split('\t')
      if (f[0] !== 'DE' || (f[4] !== 'NW' && f[3] !== 'Nordrhein-Westfalen')) continue
      if (!f[11]?.trim()) {
        grosskunden++
        continue
      }
      const plz = f[1].trim()
      const ort = f[2].trim()
      const schluessel = ortSchluessel(plz, ort)
      if (gesehen.has(schluessel)) continue
      gesehen.add(schluessel)
      // Spalte 9 (admin code3) ist der Kreisschlüssel; daraus wird das Kfz-Kennzeichen
      rows.push(leereOrtZeile(plz, ort, KFZ_KENNZEICHEN_NRW.get(f[8]?.trim() ?? '') ?? ''))
    }
    return { rows, geonames: { zeilenGesamt, zeilenNrw: rows.length, grosskunden } }
  }

  const results = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    delimiter: /\.dat$/i.test(file.name) ? '|' : '',
  })
  if (results.errors.length > 0 && results.data.length === 0) {
    throw new Error(`CSV-Fehler: ${results.errors[0].message}`)
  }
  const rows = results.data.map(record => {
    const m = buildLookup(record)
    return leereOrtZeile(
      get(m, 'plz', 'postleitzahl', 'postalcode', 'zip'),
      get(m, 'ort', 'ortsname', 'stadt', 'city', 'gemeinde'),
      get(m, 'kreis', 'kreiskuerzel', 'kreiskürzel'),
    )
  })
  return { rows }
}

export async function parseAnkreuzkompetenzCsv(file: File): Promise<AnkreuzkompetenzImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      complete(results) {
        const rows: AnkreuzkompetenzImportRow[] = results.data.map(record => {
          const m = buildLookup(record)
          return {
            _id: generateId(),
            _valid: true,
            _errors: [],
            _sent: false,
            text:           get(m, 'text', 'floskeltext', 'ankreuzkompetenz', 'inhalt', 'beschreibung'),
            fach:           get(m, 'fach', 'fachkuerzel'),
            jahrgang:       get(m, 'jahrgang', 'jg', 'jahrgangsstufe', 'stufe', 'jahrgaenge'),
            abschnitt:      get(m, 'abschnitt', 'hj', 'halbjahr'),
            istASV:         get(m, 'istasv', 'asv', 'arbeitsundsozialverhalten'),
            istAktiv:       get(m, 'istaktiv', 'aktiv'),
            istSichtbar:    get(m, 'istsichtbar', 'sichtbar'),
            sortierung:     get(m, 'sortierung', 'sort'),
            schulgliederung: get(m, 'schulgliederung', 'gliederung'),
          }
        })
        resolve(rows)
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

export function parseSchuelerSchulbesuchCsv(file: File): Promise<import('@/models/SchuelerSchulbesuch').SchuelerSchulbesuchImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        try {
          const rows = (results.data as Record<string, string>[]).map((record) => {
            const m = buildLookup(record)
            return {
              _id: generateId(),
              _valid: false,
              _errors: [] as string[],
              _sent: false,
              _schuelerId: null,
              _lookupStatus: 'pending' as const,
              _vorherigeSchuleStatus: 'empty' as const,
              _aufnehmendeSchuleStatus: 'empty' as const,
              _vorigeEntlassJahrgangStatus: 'empty' as const,
              _vorigeEntlassgrundStatus: 'empty' as const,
              _entlassungGrundStatus: 'empty' as const,
              _entlassJahrgangStatus: 'empty' as const,
              _hoechsterAbschlussStatus: 'empty' as const,
              _entlassAbschlussStatus: 'empty' as const,
              _herkunftStatus: 'empty' as const,
              _versetzungStatus: 'empty' as const,
              _uebergangsempfehlungStatus: 'empty' as const,
              // Suchschlüssel
              nachname:     get(m, 'nachname', 'name', 'familienname'),
              vorname:      get(m, 'vorname', 'firstname', 'rufname'),
              geburtsdatum: normalisiereDatum(get(m, 'geburtsdatum', 'geburtstag', 'birthdate', 'birthday', 'geb')),
              // Vorige Schule — enthält Schulnummer, wird vor dem Upload in DB-ID aufgelöst
              vorherigeSchule:           get(m, 'vorherigeschule', 'idvorherigeschule', 'vorherigeschuleid', 'vorherige schule'),
              vorigeAllgHerkunft:        get(m, 'vorigeallgherkunft', 'herkunft', 'schulformvorher'),
              vorigeEntlassdatum:        normalisiereDatum(get(m, 'vorigeentlassdatum', 'entlassdatumvorher')),
              vorigeEntlassjahrgang:     get(m, 'vorigeentlassjahrgang', 'jahrgangvorher'),
              vorigeArtLetzteVersetzung: get(m, 'vorigeartletzteversetzung', 'versetzungsart', 'letzteversetzung', 'herkunftsart'),
              vorigeEntlassgrundID:      get(m, 'vorigeentlassgrundid', 'vorigeentlassgrund', 'entlassgrundvorher'),
              vorigeBemerkung:           get(m, 'vorigebemerkung', 'bemerkung'),
              vorigeAbschlussartID:              get(m, 'vorigeabschlussartid', 'vorigeabschlussartallgemeinbildend', 'vorigeabschlussart', 'abschlussartvorher', 'abschlussvorher'),
              vorigeAbschlussartBerufsbildend:   get(m, 'vorigeabschlussartberufsbildend', 'abschlussberufsbildend', 'abschlussartberufsbildend'),
              schluesselHoechsterSchulabschluss: get(m, 'schluesselHoechsterSchulabschluss', 'schluesselhöchsterschulabschluss', 'hoechsterschulabschluss', 'höchsterschulabschluss'),
              // Entlassung von dieser Schule
              entlassungDatum:           normalisiereDatum(get(m, 'entlassungdatum', 'entlassdatum', 'entlassungsdatum')),
              entlassjahrgang:           get(m, 'entlassjahrgang', 'identlassjahrgang', 'entlassjahrgangid'),
              entlassungGrundID:         get(m, 'entlassunggrundid', 'entlassunggrund', 'entlassungsgrund', 'entlassungsgrundid'),
              entlassungAbschlussartID:  get(m, 'entlassungabschlussartid', 'entlassungabschlussart', 'abschlussart', 'abschluss'),
              // Aufnehmende Schule
              aufnehmendeSchule:         get(m, 'aufnehmendeschule', 'idaufnehmendeschule', 'aufnehmendeschuleid', 'aufnehmendeschulnummer'),
              aufnehmendWechseldatum:    normalisiereDatum(get(m, 'aufnehmendwechseldatum', 'wechseldatumaufnehmend', 'wechseldatum')),
              aufnehmendBestaetigt:      get(m, 'aufnehmendbestaetigt', 'wechselbestaetigt', 'aufnahmebestaetigt'),
              // Grundschule
              grundschuleEinschulungsjahr:             get(m, 'grundschuleeinschulungsjahr', 'einschulungsjahr', 'einschulung'),
              grundschuleEinschulungsartID:             get(m, 'grundschuleeinschulungsartid', 'grundschuleeinschulungsart', 'einschulungsart'),
              idGrundschuleJahreEingangsphase:          get(m, 'idgrundschulejahreeingangsphase', 'grundschulejahreeingangsphase', 'jahreeingangsphase', 'eingangsphase'),
              kuerzelGrundschuleUebergangsempfehlung:   get(m, 'kuerzelGrundschuleUebergangsempfehlung', 'idkuerzelgrundschuleuebergangsempfehlung', 'uebergangsempfehlung'),
              // Sekundarstufe
              sekIWechsel:               get(m, 'sekiwechsel', 'wechselseki', 'sek1wechsel'),
              sekIErsteSchulform:        get(m, 'sekiersteschulform', 'ersteschulform'),
              sekIIWechsel:              get(m, 'sekiiwechsel', 'wechselsekii', 'sek2wechsel'),
              // Kindergarten
              idDauerKindergartenbesuch: get(m, 'iddauerkindergartenbesuch', 'dauerkindergartenbesuch', 'dauerkindergarten', 'kindergartenbesuchdauer'),
              kindergartenBezeichnung:   get(m, 'kindergartenbezeichnung', 'kindergarten', 'kindergartenname', 'idkindergarten'),
              _kindergartenStatus: 'empty' as const,
              // Sprachförderung
              verpflichtungSprachfoerderkurs: get(m, 'verpflichtungsprachfoerderkurs', 'sprachfoerderpflicht'),
              teilnahmeSprachfoerderkurs:     get(m, 'teilnahmesprachfoerderkurs', 'sprachfoerderteilnahme'),
            }
          })
          resolve(rows)
        } catch (e) {
          reject(e)
        }
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

// Versucht gängige Datumsformate nach YYYY-MM-DD zu konvertieren
export function normalisiereDatum(raw: string): string {
  if (!raw) return ''
  // bereits ISO-Format
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  // DD.MM.YYYY
  const dmy = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/)
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  // MM/DD/YYYY
  const mdy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (mdy) return `${mdy[3]}-${mdy[1].padStart(2, '0')}-${mdy[2].padStart(2, '0')}`
  return raw
}

/**
 * Erzieherdaten — unterstützt die neue CSV (schueler-erzieher.csv) und den
 * Schild-NRW-3-Export SchuelerErzieher.dat (Pipe-getrennt, Spalten „Nachname 1.Person“ usw.).
 */
export function parseSchuelerErzieherCsv(file: File): Promise<import('@/models/SchuelerErzieher').SchuelerErzieherImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      // Schild-Exporte beginnen mit BOM — sonst heißt die erste Spalte "\uFEFFNachname"
      transformHeader: (h) => h.replace(/^\uFEFF/, ''),
      complete(results) {
        try {
          const rows = results.data.map((record) => {
            const m = buildLookup(record)
            const t = (...keys: string[]) => get(m, ...keys).trim()
            const strasseRaw = t('strassenname', 'strasse', 'straße', 'strae')
            const hnrExplizit = t('hausnummer', 'hausnr', 'hnr')
            const [strassenname, hausnummer] = hnrExplizit ? [strasseRaw, hnrExplizit] : splitStrasseHausnummer(strasseRaw)
            return {
              _id: generateId(),
              _valid: false,
              _errors: [] as string[],
              _sent: false,
              _schuelerId: null,
              _lookupStatus: 'pending' as const,
              _erzieherartStatus: 'empty' as const,
              _wohnortStatus: 'empty' as const,
              // Schüler (Schüler-ID optional, z. B. aus dem Erzieher-Export)
              schuelerId:   t('schuelerid', 'schülerid', 'idschueler', 'idschüler'),
              nachname:     t('nachname', 'name', 'familienname'),
              vorname:      t('vorname', 'rufname'),
              geburtsdatum: normalisiereDatum(t('geburtsdatum', 'geburtstag', 'geb')),
              erzieherart:  t('erzieherart', 'art'),
              // 1. Person (neue CSV: anrede1 …, Schild-Export: „Anrede 1.Person“ …)
              anrede1:   t('anrede1', 'anrede1.person', 'anrede'),
              titel1:    t('titel1', 'titel1.person', 'titel'),
              nachname1: t('nachname1', 'nachname1.person'),
              vorname1:  t('vorname1', 'vorname1.person'),
              email1:    t('email1', 'email1.person', 'email'),
              staatsangehoerigkeit1: t('staatsangehoerigkeit1', 'staatsangehörigkeit1', 'staatsangehoerigkeit1.person', 'staatsangehörigkeit1.person'),
              // 2. Person
              anrede2:   t('anrede2', 'anrede2.person'),
              titel2:    t('titel2', 'titel2.person'),
              nachname2: t('nachname2', 'nachname2.person'),
              vorname2:  t('vorname2', 'vorname2.person'),
              email2:    t('email2', 'email2.person'),
              staatsangehoerigkeit2: t('staatsangehoerigkeit2', 'staatsangehörigkeit2', 'staatsangehoerigkeit2.person', 'staatsangehörigkeit2.person'),
              // Adresse
              strassenname,
              hausnummer,
              hausnummerZusatz:   t('hausnummerzusatz', 'hausnummernzusatz', 'hausnrzusatz'),
              plz:                t('plz', 'postleitzahl'),
              ort:                t('ort', 'wohnort'),
              ortsteil:           t('ortsteil'),
              erhaeltAnschreiben: t('anschreiben', 'erhaeltanschreiben'),
              bemerkungen:        t('bemerkungen', 'bemerkung'),
            }
          })
          resolve(rows)
        } catch (e) {
          reject(e)
        }
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

/** Erkennt eine Erzieher-Datei (neue CSV oder SchuelerErzieher.dat) an typischen Spalten in der Kopfzeile. */
export async function istErzieherDatei(file: File): Promise<boolean> {
  const kopf = (await file.slice(0, 4096).text()).replace(/^﻿/, '').split(/\r?\n/)[0] ?? ''
  const spalten = kopf.split(/[;|,\t]/).map(s => normalizeKey(s.replace(/"/g, '').trim()))
  return spalten.some(s => ['erzieherart', 'nachname1', 'nachname1.person'].includes(s))
}

/**
 * Lernabschnittsdaten — unterstützt die neue CSV (schueler-lernabschnitte.csv) und den
 * Schild-NRW-Export SchuelerLernabschnittsdaten.dat (Pipe-getrennt, Spalten „Jahr“, „Abschnitt“, „SummeFehlstd“ usw.).
 */
export function parseSchuelerLernabschnittCsv(file: File): Promise<import('@/models/SchuelerLernabschnitt').SchuelerLernabschnittImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      // Schild-Exporte beginnen mit BOM — sonst heißt die erste Spalte "﻿Nachname"
      transformHeader: (h) => h.replace(/^﻿/, ''),
      complete(results) {
        try {
          const rows = results.data.map((record) => {
            const m = buildLookup(record)
            const t = (...keys: string[]) => get(m, ...keys).trim()
            return {
              _id: generateId(),
              _valid: false,
              _errors: [] as string[],
              _fehlerFelder: [] as string[],
              _sent: false,
              _schuelerId: null,
              _lookupStatus: 'pending' as const,
              _idSchuljahresabschnitt: null,
              // Schüler (Schüler-ID optional, z. B. aus dem Schülerexport)
              schuelerId:   t('schuelerid', 'schülerid', 'idschueler', 'idschüler'),
              nachname:     t('nachname', 'name', 'familienname'),
              vorname:      t('vorname', 'rufname'),
              geburtsdatum: normalisiereDatum(t('geburtsdatum', 'geburtstag', 'geb')),
              // Abschnitt (Schild: „Jahr“; „2021/22“ wird auf 2021 gekürzt)
              schuljahr: t('schuljahr', 'jahr').replace(/^(\d{4}).*$/, '$1'),
              abschnitt: t('abschnitt', 'halbjahr'),
              wechselNr: t('wechselnr', 'wechselnummer'),
              // Zuordnung
              jahrgang:          t('jahrgang'),
              klasse:            t('klasse'),
              tutor:             t('tutor', 'klassenlehrer', 'klassenlehrerin'),
              schulgliederung:   t('schulgliederung', 'gliederung', 'bildungsgang'),
              organisationsform: t('organisationsform', 'orgform'),
              klassenart:        t('klassenart'),
              epJahre:           t('epjahre', 'eingangsphase', 'jahreeingangsphase'),
              // Förderung
              foerderschwerpunkt1: t('foerderschwerpunkt', 'förderschwerpunkt', 'foerderschwerpunkt1', 'förderschwerpunkt1'),
              foerderschwerpunkt2: t('foerderschwerpunkt2', 'förderschwerpunkt2', '2.förderschwerpunkt', '2.foerderschwerpunkt'),
              schwerbehinderung:   t('schwerbehinderung', 'schwerstbehinderung'),
              // Bewertung
              gewertet:       t('gewertet', 'wertung'),
              wiederholung:   t('wiederholung'),
              versetzung:     t('versetzung', 'versetzungsvermerk'),
              abschlussart:   t('abschlussart', 'abschluss'),
              datumKonferenz: normalisiereDatum(t('konferenzdatum', 'datumkonferenz')),
              datumZeugnis:   normalisiereDatum(t('zeugnisdatum', 'datumzeugnis')),
              zeugnisart:     t('zeugnisart'),
              // Fehlstunden
              fehlstundenGesamt:         t('fehlstunden', 'fehlstundengesamt', 'summefehlstd'),
              fehlstundenUnentschuldigt: t('fehlstundenunentschuldigt', 'summefehlstdunentschuldigt'),
              fehlstundenGrenzwert:      t('fehlstundengrenzwert'),
              // Zeitraum
              datumAnfang: normalisiereDatum(t('datumvon', 'datumanfang', 'beginn')),
              datumEnde:   normalisiereDatum(t('datumbis', 'datumende', 'ende')),
              // Nur Anzeige
              abschlussAllgemein:     t('abschlussallgemein', 'allg.bildenderabschluss'),
              abschlussBerufsbildend: t('abschlussberufsbildend', 'berufsbez.abschluss'),
            }
          })
          resolve(rows)
        } catch (e) {
          reject(e)
        }
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

/**
 * Erkennt eine Lernabschnitts-Datei (neue CSV oder SchuelerLernabschnittsdaten.dat): Schuljahr + Abschnitt
 * und mindestens zwei typische Bewertungsspalten. Schuljahr + Abschnitt allein reichen nicht —
 * die stehen auch in SchuelerBasisdaten.dat, Klassen- und Unterrichtsdateien.
 */
export async function istLernabschnittDatei(file: File): Promise<boolean> {
  const kopf = (await file.slice(0, 4096).text()).replace(/^﻿/, '').split(/\r?\n/)[0] ?? ''
  const spalten = kopf.split(/[;|,\t]/).map(s => normalizeKey(s.replace(/"/g, '').trim()))
  const typisch = ['wertung', 'gewertet', 'wiederholung', 'versetzung', 'konferenzdatum', 'zeugnisdatum', 'summefehlstd', 'fehlstundengesamt']
  return spalten.includes('abschnitt')
    && (spalten.includes('jahr') || spalten.includes('schuljahr'))
    && spalten.filter(s => typisch.includes(s)).length >= 2
}

type Spaltenleser = (...keys: string[]) => string

/** Zeilen, die Angaben zu vorhandenen Schülern oder Lehrkräften ändern; felder liest die fachlichen Spalten */
function parsePersonZeilen<F extends object>(file: File, person: import('@/models/PersonImport').PersonArt, felder: (t: Spaltenleser) => F) {
  return new Promise<(import('@/models/PersonImport').PersonImportZeile & F)[]>((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      transformHeader: (h) => h.replace(/^\uFEFF/, ''),
      complete(results) {
        try {
          resolve(results.data.map((record) => {
            const m = buildLookup(record)
            const t: Spaltenleser = (...keys) => get(m, ...keys).trim()
            const schueler = person === 'schueler'
            return {
              _id: generateId(),
              _valid: false,
              _errors: [] as string[],
              _fehlerFelder: [] as string[],
              _sent: false,
              _personId: null,
              _lookupStatus: 'pending' as const,
              personId: schueler
                ? t('schuelerid', 'schülerid', 'idschueler', 'idschüler')
                : t('lehrerid', 'idlehrer'),
              nachname:     t('nachname', 'name', 'familienname'),
              vorname:      t('vorname', 'rufname'),
              geburtsdatum: schueler ? normalisiereDatum(t('geburtsdatum', 'geburtstag', 'geb')) : '',
              kuerzel:      schueler ? '' : t('kuerzel', 'kürzel', 'lehrerkuerzel', 'lehrerkürzel'),
              ...felder(t),
            }
          }))
        } catch (e) {
          reject(e)
        }
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

/**
 * Einwilligungen bzw. Lernplattform-Zustimmungen — eine Zeile je Person und Katalogeintrag.
 * eintragSpalten/idSpalten: Spaltennamen für Name bzw. ID der Einwilligungsart oder Lernplattform.
 */
export function parseZustimmungCsv(
  file: File,
  person: import('@/models/PersonImport').PersonArt,
  eintragSpalten: string[],
  idSpalten: string[],
): Promise<import('@/models/PersonImport').ZustimmungImportRow[]> {
  return parsePersonZeilen(file, person, t => ({
    _idEintrag: null,
    eintragId:  t(...idSpalten),
    eintrag:    t(...eintragSpalten),
    abgefragt:  t('abgefragt', 'einwilligungabgefragt'),
    zugestimmt: t('zugestimmt', 'einwilligungnutzung'),
  }))
}

const abschnittBezug = (t: Spaltenleser) => ({
  // „2026/27“ wird auf 2026 gekürzt
  schuljahr: t('schuljahr', 'jahr').replace(/^(\d{4}).*$/, '$1'),
  abschnitt: t('abschnitt', 'halbjahr'),
  _idSchuljahresabschnitt: null,
})

/** Grunddaten von Lehrkräften je Schuljahresabschnitt */
export function parseLehrerAbschnittsdatenCsv(file: File): Promise<import('@/models/LehrerAbschnitt').AbschnittsdatenImportRow[]> {
  return parsePersonZeilen(file, 'lehrer', t => ({
    ...abschnittBezug(t),
    pflichtstundensoll: t('pflichtstundensoll', 'pflichtstunden'),
    rechtsverhaeltnis:  t('rechtsverhaeltnis', 'rechtsverhältnis'),
    beschaeftigungsart: t('beschaeftigungsart', 'beschäftigungsart'),
    einsatzstatus:      t('einsatzstatus'),
    stammschulnummer:   t('stammschulnummer', 'stammschulnr', 'stammschule'),
    _ids: {},
  }))
}

/** Anrechnungen, Mehr-, Minderleistungen und Funktionen — eine Zeile je Eintrag */
export function parseLehrerEintraegeCsv(file: File): Promise<import('@/models/LehrerAbschnitt').LehrerEintragImportRow[]> {
  return parsePersonZeilen(file, 'lehrer', t => ({
    ...abschnittBezug(t),
    art:        t('art'),
    grund:      t('grund', 'funktion'),
    idFunktion: t('idfunktion'),
    anzahl:     t('anzahl', 'stunden'),
    _art: null,
    _idGrund: null,
  }))
}

/** Lehrämter, Lehrbefähigungen und Fachrichtungen — eine Zeile je Eintrag */
export function parseLehraemterCsv(file: File): Promise<import('@/models/LehrerQualifikation').LehramtImportRow[]> {
  return parsePersonZeilen(file, 'lehrer', t => ({
    lehramt:     t('lehramt'),
    art:         t('art'),
    schluessel:  t('schluessel', 'schlüssel'),
    anerkennung: t('anerkennung', 'anerkennungsgrund'),
    _auftrag: null,
  }))
}

/** Unterrichtsfächer von Lehrkräften — eine Zeile je Fach */
export function parseUnterrichtsfaecherCsv(file: File): Promise<import('@/models/LehrerQualifikation').UnterrichtsfachImportRow[]> {
  return parsePersonZeilen(file, 'lehrer', t => ({
    fach:       t('fach', 'fachkuerzel', 'fachkürzel'),
    idFach:     t('idfach'),
    sek1:       t('sek1', 'seki', 'istsek1'),
    sek2:       t('sek2', 'sekii', 'istsek2'),
    bemerkung:  t('bemerkung'),
    gueltigVon: normalisiereDatum(t('gueltigvon', 'gültigvon')),
    gueltigBis: normalisiereDatum(t('gueltigbis', 'gültigbis')),
    _idFach: null,
  }))
}

/** Personaldaten von Lehrkräften; die Spaltennamen entsprechen denen des Lehrerexports oder den Bezeichnungen */
export function parseLehrerPersonaldatenCsv(file: File): Promise<import('@/models/PersonImport').PersonaldatenImportRow[]> {
  return parsePersonZeilen(file, 'lehrer', t => Object.fromEntries(
    PERSONALDATEN_FELDER.map(({ key, label, art }) => {
      const wert = t(key, label)
      return [key, art === 'datum' ? normalisiereDatum(wert) : wert]
    }),
  ) as Record<import('@/models/PersonImport').PersonaldatenFeld, string>)
}

/** Vermerke zu Schülern — eine Zeile je Vermerk, auch aus dem Schild-Export SchuelerVermerke.dat */
export function parseSchuelerVermerkCsv(file: File): Promise<import('@/models/SchuelerVermerk').SchuelerVermerkImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      transformHeader: (h) => h.replace(/^\uFEFF/, ''),
      complete(results) {
        try {
          const rows = results.data.map((record) => {
            const m = buildLookup(record)
            const t = (...keys: string[]) => get(m, ...keys).trim()
            return {
              _id: generateId(),
              _valid: false,
              _errors: [] as string[],
              _fehlerFelder: [] as string[],
              _sent: false,
              _schuelerId: null,
              _lookupStatus: 'pending' as const,
              _idVermerkart: null,
              _neueArt: null,
              schuelerId:   t('schuelerid', 'schülerid', 'idschueler', 'idschüler'),
              nachname:     t('nachname', 'name', 'familienname'),
              vorname:      t('vorname', 'rufname'),
              geburtsdatum: normalisiereDatum(t('geburtsdatum', 'geburtstag', 'geb')),
              vermerkartId: t('idvermerkart'),
              vermerkart:   t('vermerkart'),
              bemerkung:    t('vermerk', 'bemerkung', 'text'),
              datum:        normalisiereDatum(t('datum')),
            }
          })
          resolve(rows)
        } catch (e) {
          reject(e)
        }
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

// ── Sprachen ─────────────────────────────────────────────────────────────────

type Spaltenwerte = (...keys: string[]) => string

/** Gemeinsames Einlesen mit Angaben zum Schüler; felder liefert die Spalten der jeweiligen Datenart */
function parseSchuelerZeilen<F extends object>(file: File, felder: (t: Spaltenwerte) => F) {
  return new Promise<(import('@/models/SchuelerImportZeile').SchuelerImportZeile & F)[]>((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      transformHeader: (h) => h.replace(/^\uFEFF/, ''),
      complete(results) {
        try {
          resolve(results.data.map((record) => {
            const m = buildLookup(record)
            const t: Spaltenwerte = (...keys) => get(m, ...keys).trim()
            return {
              _id: generateId(),
              _valid: false,
              _errors: [] as string[],
              _fehlerFelder: [] as string[],
              _sent: false,
              _schuelerId: null,
              _lookupStatus: 'pending' as const,
              schuelerId:     t('schuelerid', 'schülerid', 'idschueler', 'idschüler'),
              nachname:       t('nachname', 'name', 'familienname'),
              vorname:        t('vorname', 'rufname'),
              geburtsdatum:   normalisiereDatum(t('geburtsdatum', 'geburtstag', 'geb')),
              ...felder(t),
            }
          }))
        } catch (e) {
          reject(e)
        }
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

const sprachFelder = (t: Spaltenwerte) => ({
  sprache:        t('sprache', 'fach'),
  referenzniveau: t('referenzniveau', 'gerniveau'),
})

/** Sprachenfolge — neue CSV oder Schild-Export SchuelerSprachenfolgen.dat (Spalten „Fach“, „Jahrgang von“ …) */
export function parseSprachbelegungCsv(file: File): Promise<import('@/models/SchuelerSprache').SprachbelegungImportRow[]> {
  return parseSchuelerZeilen(file, (t) => ({
    ...sprachFelder(t),
    reihenfolge:    t('reihenfolge'),
    jahrgangVon:    t('jahrgangvon', 'belegungvonjahrgang'),
    abschnittVon:   t('abschnittvon', 'belegungvonabschnitt'),
    jahrgangBis:    t('jahrgangbis', 'belegungbisjahrgang'),
    abschnittBis:   t('abschnittbis', 'belegungbisabschnitt'),
    kleinesLatinum: t('kleineslatinum', 'hatkleineslatinum'),
    latinum:        t('latinum', 'hatlatinum'),
    graecum:        t('graecum', 'hatgraecum'),
    hebraicum:      t('hebraicum', 'hathebraicum'),
    nachweis:       t('nachweis', 'istnachweis'),
  }))
}

/** Sprachprüfungen: herkunftssprachlicher Unterricht und Feststellungsprüfungen */
export function parseSprachpruefungCsv(file: File): Promise<import('@/models/SchuelerSprache').SprachpruefungImportRow[]> {
  return parseSchuelerZeilen(file, (t) => ({
    ...sprachFelder(t),
    pruefungsart:       t('pruefungsart', 'prüfungsart'),
    jahrgang:           t('jahrgang'),
    pruefungsdatum:     normalisiereDatum(t('pruefungsdatum', 'prüfungsdatum')),
    anspruchsniveau:    t('anspruchsniveau', 'anspruchsniveauid'),
    note:               t('note'),
    zeugnisbezeichnung: t('zeugnisbezeichnung'),
    ersetztErste:       t('ersetzterstefremdsprache', 'kannerstepflichtfremdspracheersetzen'),
    ersetztZweite:      t('ersetztzweitefremdsprache', 'kannzweitepflichtfremdspracheersetzen'),
    ersetztWahlpflicht: t('ersetztwahlpflichtfremdsprache', 'kannwahlpflichtfremdspracheersetzen'),
    fortgefuehrt:       t('alsfortgefuehrtesprache', 'alsfortgeführtesprache', 'kannbelegungalsfortgefuehrtespracheerlauben'),
  }))
}

/** Erkennt an der Kopfzeile, ob eine Sprachdatei Prüfungen oder die Sprachenfolge enthält; null = unklar */
export async function erkenneSprachDatei(file: File): Promise<'belegungen' | 'pruefungen' | null> {
  const kopf = (await file.slice(0, 4096).text()).replace(/^\uFEFF/, '').split(/\r?\n/)[0] ?? ''
  const spalten = kopf.split(/[;|,\t]/).map(s => normalizeKey(s.replace(/"/g, '').trim()))
  if (spalten.some(s => ['pruefungsart', 'prüfungsart'].includes(s))) return 'pruefungen'
  if (spalten.some(s => ['reihenfolge', 'jahrgangvon', 'abschnittvon', 'belegungvonjahrgang'].includes(s))) return 'belegungen'
  return null
}

// ── Abiturdaten ──────────────────────────────────────────────────────────────

type AbiturZeile = import('@/models/SchuelerAbitur').AbiturImportRow

/** Spaltennamen der Kopfzeile, normalisiert */
async function kopfSpalten(file: File): Promise<string[]> {
  const kopf = (await file.slice(0, 4096).text()).replace(/^﻿/, '').split(/\r?\n/)[0] ?? ''
  return kopf.split(/[;|,\t]/).map(s => normalizeKey(s.replace(/"/g, '').trim()))
}

const abiturFelder = (t: Spaltenwerte) => {
  // Schild kennzeichnet einen Rücktritt in der Spalte „Zugelassen“ mit R
  const zugelassenRoh = t('zugelassen', 'zulassung')
  const ruecktritt = zugelassenRoh.toUpperCase() === 'R'
  return {
    ab1:             t('ab1', 'abifach1', 'lk1'),
    ab2:             t('ab2', 'abifach2', 'lk2'),
    ab3:             t('ab3', 'abifach3', 'gks'),
    ab4:             t('ab4', 'abifach4', 'gkm'),
    ab5:             t('ab5', 'abifach5'),
    ab6:             t('ab6', 'abifach6'),
    ab7:             t('ab7', 'abifach7'),
    ab8:             t('ab8', 'abifach8'),
    note:            normalisiereAbiturNote(t('note', 'abiturnote', 'gesamtnote')),
    zugelassen:      ruecktritt ? '' : zugelassenRoh,
    bestanden:       t('bestanden'),
    zurueckgetreten: ruecktritt ? 'J' : t('zurueckgetreten', 'zurückgetreten', 'ruecktritt', 'rücktritt'),
    _statistik:      '',
    _abschnitt:      '',
    _abschnittAbweichung: false,
    _umfang:         '',
  }
}

/**
 * Abiturdaten — drei Formate:
 * - CSV mit einer Zeile je Schüler (Spalten ab1 … ab5 bzw. LK1, LK2, GKS, GKM)
 * - CSV mit einer Zeile je Schüler und Fach (Spalten fach und abiturfach) für alle Angaben des Servers;
 *   Ergebnisse des Schülers genügen in einer seiner Zeilen
 * - Delphi-Dateien SchuelerAbitur.dat (Ergebnisse) und SchuelerAbiFaecher.dat (je Fach eine Zeile); Schüler
 *   ohne Prüfungsfächer, Note und Zulassung (in SchuelerAbitur.dat die meisten) entfallen. „Jahr“ und
 *   „Abschnitt“ sind der Abschnitt des Exports und werden nicht übernommen.
 * Die Zeilen werden je Schüler zu einer Zeile zusammengeführt.
 */
export async function parseAbiturDateien(files: File[]): Promise<AbiturZeile[]> {
  const zeilen: AbiturZeile[] = []
  const delphi = new Map<string, AbiturZeile>()
  const schluessel = (z: { schuelerId: string; nachname: string; vorname: string; geburtsdatum: string }) =>
    z.schuelerId || [z.nachname, z.vorname].map(s => s.trim().toLowerCase()).join('|') + `|${z.geburtsdatum}`
  const fachZeilen: { vorlage: AbiturZeile; fach: string; abifach: string; angaben: ReturnType<typeof delphiFach> }[] = []

  for (const file of files) {
    const spalten = await kopfSpalten(file)
    if (spalten.includes('abifach') && spalten.includes('fach')) {
      const rows = await parseSchuelerZeilen(file, (t) => ({ ...abiturFelder(t), fach: t('fach'), abifach: t('abifach'), angaben: delphiFach(t) }))
      for (const { fach, abifach, angaben, ...vorlage } of rows) {
        if (fach) fachZeilen.push({ vorlage, fach, abifach, angaben })
      }
    } else if (spalten.includes('abiturfach') && spalten.includes('fach')) {
      zeilen.push(...await parseAbiturFachCsv(file, schluessel))
    } else if (spalten.some(s => ['ab1', 'abifach1', 'lk1'].includes(s))) {
      const rows = await parseSchuelerZeilen(file, (t) => ({ ...abiturFelder(t), angaben: csvKopf(t) }))
      zeilen.push(...rows.map(({ angaben, ...row }) => ({ ...row, _details: { ...angaben, faecher: [], alleFaecher: false } })))
    } else if (spalten.some(s => ['zugelassen', 'bestanden', 'gesamtnote', 'abiturnote'].includes(s))) {
      const rows = await parseSchuelerZeilen(file, (t) => ({ ...abiturFelder(t), angaben: delphiKopf(t) }))
      for (const { angaben, ...row } of rows) {
        delphi.set(schluessel(row), { ...row, _details: { ...angaben, faecher: [], alleFaecher: false } })
      }
    } else {
      throw new Error(`${file.name}: unbekanntes Format – erwartet werden Spalten ab1 … ab4 (bzw. LK1, LK2, GKS, GKM), die Spalten fach und abiturfach oder die Delphi-Dateien SchuelerAbitur.dat und SchuelerAbiFaecher.dat`)
    }
  }

  // Die Fächer gehören zu den Schülern aus SchuelerAbitur.dat; fehlt der Schüler dort, nur mit Fächern
  for (const { vorlage, fach, abifach, angaben } of fachZeilen) {
    const key = schluessel(vorlage)
    let row = delphi.get(key)
    if (!row) {
      row = { ...vorlage, note: '', zugelassen: '', bestanden: '', zurueckgetreten: '' }
      delphi.set(key, row)
    }
    row._details ??= { werte: {}, faecher: [], alleFaecher: false, fehler: [] }
    row._details.alleFaecher = true
    row._details.faecher.push({ fach, werte: angaben.werte })
    row._details.fehler.push(...angaben.fehler.map(text => `${fach}: ${text}`))
    setzeAbiturfach(row, fach, abifach)
  }

  const hatAngaben = (r: AbiturZeile) =>
    !!(r.ab1 || r.ab2 || r.ab3 || r.ab4 || r.ab5 || r.note) ||
    [r.zugelassen, r.bestanden, r.zurueckgetreten].some(v => parseJaNein(v) === true)
  zeilen.push(...[...delphi.values()].filter(hatAngaben))
  return zeilen
}

/** Trägt das Fach als Prüfungsfach ein, wenn die Nummer eine Abiturfachnummer ist */
function setzeAbiturfach(row: AbiturZeile, fach: string, nummer: string): void {
  const nr = Number(nummer)
  if (!Number.isInteger(nr) || nr < 1 || nr > 8) return
  const feld = `ab${nr}` as 'ab1'
  // Mehrere Fächer mit derselben Nummer bleiben sichtbar und fallen in der Prüfung auf
  row[feld] = row[feld] ? `${row[feld]}, ${fach}` : fach
}

/** CSV mit einer Zeile je Schüler und Fach */
async function parseAbiturFachCsv(file: File, schluessel: (z: AbiturZeile) => string): Promise<AbiturZeile[]> {
  const rows = await parseSchuelerZeilen(file, (t) => ({
    ...abiturFelder(t),
    fach: t('fach'),
    abiturfach: t('abiturfach'),
    lehrer: t('lehrer', 'fachlehrer'),
    kopf: csvKopf(t),
    angaben: csvFach(t),
  }))
  const jeSchueler = new Map<string, AbiturZeile>()
  const STATUS = ['note', 'zugelassen', 'bestanden', 'zurueckgetreten'] as const

  for (const { fach, abiturfach, lehrer, kopf, angaben, ...zeile } of rows) {
    const key = schluessel(zeile)
    let row = jeSchueler.get(key)
    if (!row) {
      row = { ...zeile, _details: { werte: {}, faecher: [], alleFaecher: false, fehler: [] } }
      jeSchueler.set(key, row)
    }
    const details = row._details!
    // Ergebnisse des Schülers dürfen in jeder Zeile stehen, müssen dann aber übereinstimmen
    const widerspruch = (spalte: string) => {
      const text = `Spalte „${spalte}“ hat in den Zeilen des Schülers verschiedene Werte`
      if (!details.fehler.includes(text)) details.fehler.push(text)
    }
    for (const feld of STATUS) {
      if (!zeile[feld]) continue
      if (!row[feld]) row[feld] = zeile[feld]
      else if (row[feld] !== zeile[feld]) widerspruch(feld)
    }
    const werte = details.werte as Record<string, unknown>
    for (const [feld, wert] of Object.entries(kopf.werte)) {
      if (werte[feld] === undefined) werte[feld] = wert
      else if (werte[feld] !== wert) widerspruch(feld)
    }
    details.fehler.push(...kopf.fehler)
    if (!fach) continue
    details.faecher.push({ fach, lehrer, werte: angaben.werte })
    details.fehler.push(...angaben.fehler.map(text => `${fach}: ${text}`))
    setzeAbiturfach(row, fach, abiturfach)
  }
  return [...jeSchueler.values()]
}

/** KAoA-Einträge — Schild-NRW hat dafür keinen Export, das Format ist eigens für SVWS-Import festgelegt */
export function parseKAoACsv(file: File): Promise<import('@/models/SchuelerKAoA').KAoAImportRow[]> {
  return parseSchuelerZeilen(file, (t) => ({
    schuljahr:       t('schuljahr', 'jahr').replace(/^(\d{4}).*$/, '$1'),
    abschnitt:       t('abschnitt', 'halbjahr'),
    zusatzmerkmal:   t('zusatzmerkmal'),
    anschlussoption: t('anschlussoption'),
    berufsfeld:      t('berufsfeld'),
    ebene4:          t('ebene4'),
    bemerkung:       t('bemerkung'),
    _jahrgang:       '',
  }))
}

/** Telefonnummern — neue CSV oder Schild-Export SchuelerTelefonnummern.dat (Spalten „Telefonnr.“ und „Art“) */
export function parseTelefonCsv(file: File): Promise<import('@/models/SchuelerTelefon').SchuelerTelefonImportRow[]> {
  return parseSchuelerZeilen(file, (t) => ({
    telefonartId:  t('idtelefonart', 'telefonartid'),
    telefonart:    t('telefonart', 'art'),
    telefonnummer: t('telefonnummer', 'telefonnr.', 'telefon', 'nummer'),
    bemerkung:     t('bemerkung'),
    gesperrt:      t('gesperrt', 'istgesperrt'),
    sortierung:    t('sortierung'),
    _neueArt:      null,
    _entscheidung: null,
  }))
}

/** Betriebe beim Schüler (Ausbildung, Praktikum); Adresse und Telefon dienen dem Vergleich und dem Anlegen */
export function parseSchuelerBetriebeCsv(file: File): Promise<import('@/models/SchuelerBetrieb').SchuelerBetriebImportRow[]> {
  return parseSchuelerZeilen(file, (t) => {
    const strasseRaw = t('strasse', 'straße', 'betriebstrasse')
    const hnr = t('hausnummer', 'hausnr', 'hnr')
    const [strasse, hausnummer] = hnr ? [strasseRaw, hnr] : splitStrasseHausnummer(strasseRaw)
    return {
      betriebId:          t('idbetrieb', 'betriebid'),
      betrieb:            t('betrieb', 'betriebname', 'betriebsname', 'firma'),
      strasse,
      hausnummer,
      plz:                t('plz', 'postleitzahl'),
      ort:                t('ort'),
      telefon:            t('telefon', 'telefonnummer', 'betriebtelefon', 'tel'),
      ansprechpartner:    t('ansprechpartner'),
      betreuungslehrer:   t('betreuungslehrer', 'betreuungslehrkraft'),
      beschaeftigungsart: t('beschaeftigungsart', 'beschäftigungsart'),
      nameAusbilder:      t('ausbilder', 'nameausbilder', 'betreuer'),
      vertragsbeginn:     normalisiereDatum(t('vertragsbeginn')),
      vertragsende:       normalisiereDatum(t('vertragsende')),
      istPraktikum:       t('praktikum', 'istpraktikum'),
      erhaeltAnschreiben: t('erhaeltanschreiben', 'erhältanschreiben', 'anschreiben'),
      _neuerBetrieb:      null,
      _entscheidung:      null,
    }
  })
}

/**
 * Teilleistungsarten — CSV mit „bezeichnung“, „sortierung“, „sichtbar“ oder der Schild-Export
 * SchuelerTeilleistungen.dat. Aus ihm werden nur die verschiedenen Werte der Spalte „Teilleistung“
 * übernommen; Angaben zu Schülern werden nicht gespeichert.
 */
export function parseTeilleistungsartenCsv(file: File): Promise<import('@/models/Teilleistungsart').TeilleistungsartImportRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: /\.dat$/i.test(file.name) ? '|' : '',
      transformHeader: (h) => h.replace(/^\uFEFF/, ''),
      complete(results) {
        try {
          const lookups = results.data.map(buildLookup)
          const zeile = (bezeichnung: string, sortierung = '', sichtbar = '') => ({
            _id: generateId(),
            _valid: false,
            _errors: [] as string[],
            _sent: false,
            _vorhanden: false,
            bezeichnung,
            sortierung,
            sichtbar,
          })
          const spalten = new Set(lookups.flatMap(m => [...m.keys()]))
          if (!spalten.has('bezeichnung') && spalten.has('teilleistung')) {
            const namen = new Set(lookups.map(m => get(m, 'teilleistung').trim()).filter(Boolean))
            resolve([...namen].sort((a, b) => a.localeCompare(b, 'de', { numeric: true })).map(n => zeile(n)))
          } else if (spalten.has('bezeichnung')) {
            resolve(lookups.map(m => zeile(
              get(m, 'bezeichnung').trim(),
              get(m, 'sortierung').trim(),
              get(m, 'sichtbar', 'istsichtbar').trim(),
            )))
          } else {
            reject(new Error('Die Datei hat weder eine Spalte „bezeichnung“ noch „Teilleistung“'))
          }
        } catch (e) {
          reject(e)
        }
      },
      error(err) {
        reject(new Error(`CSV-Fehler: ${err.message}`))
      },
    })
  })
}

/**
 * Liest eine Katalogdatei der Kachel „Weitere Kataloge“. Jede Spalte wird über ihren Feldnamen
 * oder einen Alias erkannt; fehlt eine Pflichtspalte ganz, wird die Datei abgelehnt.
 */
export async function parseKatalogCsv(
  file: File,
  spalten: import('@/models/WeitereKataloge').KatalogSpalte[],
): Promise<import('@/models/WeitereKataloge').KatalogImportRow[]> {
  const text = (await file.text()).replace(/^﻿/, '')
  const results = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    delimiter: /\.dat$/i.test(file.name) ? '|' : '',
  })
  if (results.errors.length > 0 && results.data.length === 0) {
    throw new Error(`CSV-Fehler: ${results.errors[0].message}`)
  }
  const lookups = results.data.map(buildLookup)
  const vorhanden = new Set((results.meta.fields ?? []).map(normalizeKey))
  const namen = (s: import('@/models/WeitereKataloge').KatalogSpalte) => [s.feld, ...(s.aliase ?? [])]
  const fehlend = spalten.filter(s => s.pflicht && !s.inDateiOptional && !namen(s).some(n => vorhanden.has(normalizeKey(n))))
  if (fehlend.length > 0) {
    throw new Error(`Spalte fehlt: ${fehlend.map(s => `„${s.feld}“`).join(', ')}`)
  }
  return lookups
    .map(m => Object.fromEntries(spalten.map(s => [s.feld, get(m, ...namen(s)).trim()])))
    .filter(werte => Object.values(werte).some(Boolean))
    .map(werte => ({ _id: generateId(), _valid: false, _errors: [], _sent: false, _vorhanden: false, werte }))
}

/**
 * Liest Stammdaten der Schule. Erkannt werden zwei Formen: eine Kopfzeile mit den Feldnamen und
 * eine Datenzeile, oder zwei Spalten „feld“ und „wert“ mit einer Zeile je Feld.
 * Leere Werte werden übergangen; unbekannte Spalten bzw. Felder werden gemeldet.
 */
export async function parseSchulStammdatenCsv(
  file: File,
  felder: import('@/models/SchulStammdatenImport').SchulFeld[],
): Promise<{ werte: Record<string, string>; unbekannt: string[] }> {
  const text = (await file.text()).replace(/^﻿/, '')
  const results = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    delimiter: /\.dat$/i.test(file.name) ? '|' : '',
  })
  if (results.errors.length > 0 && results.data.length === 0) {
    throw new Error(`CSV-Fehler: ${results.errors[0].message}`)
  }
  const namen = new Map<string, string>()
  for (const f of felder) {
    for (const n of [f.feld, ...(f.aliase ?? [])]) namen.set(normalizeKey(n), f.feld)
  }
  const spalten = (results.meta.fields ?? []).map(normalizeKey)
  const werte: Record<string, string> = {}
  const unbekannt: string[] = []
  const setze = (name: string, wert: string) => {
    const feld = namen.get(normalizeKey(name))
    if (!feld) unbekannt.push(name)
    else if (wert.trim()) werte[feld] = wert.trim()
  }

  if (spalten.length === 2 && spalten[0] === 'feld' && spalten[1] === 'wert') {
    for (const zeile of results.data) {
      const m = buildLookup(zeile)
      if (get(m, 'feld').trim()) setze(get(m, 'feld'), get(m, 'wert'))
    }
  } else {
    if (results.data.length !== 1) {
      throw new Error(`Erwartet wird genau eine Datenzeile, die Datei hat ${results.data.length}`)
    }
    for (const [name, wert] of Object.entries(results.data[0])) setze(name, wert ?? '')
  }
  return { werte, unbekannt }
}
