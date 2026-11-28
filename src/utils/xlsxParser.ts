import readXlsxFile from 'read-excel-file/browser'
import { type SchuelerImportRow } from '@/models/Schueler'
import { type LehrerImportRow } from '@/models/Lehrer'
import { type FloskelImportRow } from '@/models/Floskel'
import type { AnkreuzkompetenzImportRow } from '@/models/Ankreuzkompetenz'
import { generateId } from './idHelper'
import { normalisiereDatum, SCHUELER_KNOWN_KEYS, LEHRER_KNOWN_KEYS, splitStrasseHausnummer } from './csvParser'

type CellValue = string | number | boolean | Date | null
type SheetObject = { sheet: string; data: CellValue[][] }

/** Gleicht beide Rückgabeformate von readXlsxFile aus (flat CellValue[][] vs. [{sheet,data}][]) */
function extractRows(raw: unknown): CellValue[][] {
  if (!Array.isArray(raw) || raw.length === 0) return []
  const first = raw[0]
  if (!Array.isArray(first) && first !== null && typeof first === 'object' && 'data' in first) {
    return (first as SheetObject).data
  }
  return raw as CellValue[][]
}

function normalize(val: CellValue): string {
  if (val === null || val === undefined) return ''
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return String(val).trim()
}

function buildHeaderMap(header: CellValue[]): Map<string, number> {
  const map = new Map<string, number>()
  header.forEach((cell, i) => {
    const key = normalize(cell).toLowerCase().replace(/[\s_-]/g, '')
    map.set(key, i)
  })
  return map
}

function col(row: CellValue[], headerMap: Map<string, number>, ...keys: string[]): string {
  for (const k of keys) {
    const idx = headerMap.get(k.toLowerCase().replace(/[\s_-]/g, ''))
    if (idx !== undefined) return normalize(row[idx])
  }
  return ''
}

export async function parseSchuelerXlsx(file: File): Promise<{ rows: SchuelerImportRow[]; unmappedHeaders: string[] }> {
  const allRows = extractRows(await readXlsxFile(file) as unknown)
  if (allRows.length < 2) return { rows: [], unmappedHeaders: [] }
  const headerRow = allRows[0]
  const originalHeaders = headerRow.map(normalize)
  const headerMap = buildHeaderMap(headerRow)
  const rows: SchuelerImportRow[] = allRows.slice(1).map(row => {
    const rawData: Record<string, string> = {}
    originalHeaders.forEach((h, i) => { rawData[h] = normalize(row[i]) })
    const strasseRaw = col(row, headerMap, 'straße', 'strasse', 'strassenname', 'street', 'adresse')
    const explicitHnr = col(row, headerMap, 'hausnummer', 'hnr', 'hausnr')
    const [strassenname, hausnummer] = explicitHnr ? [strasseRaw, explicitHnr] : splitStrasseHausnummer(strasseRaw)
    return {
      _id: generateId(),
      _valid: true,
      _errors: [],
      _sent: false,
      _rawData: rawData,
      schuelerId:                  col(row, headerMap, 'schuelerid', 'schülerid', 'idschueler', 'idschüler'),
      // Personaldaten
      nachname:                    col(row, headerMap, 'nachname', 'name', 'familienname', 'last name', 'lastname'),
      vorname:                     col(row, headerMap, 'vorname', 'firstname', 'first name', 'rufname'),
      alleVornamen:                col(row, headerMap, 'allevornamen', 'vornamen', 'alle vornamen'),
      geburtsname:                 col(row, headerMap, 'geburtsname', 'mädchenname', 'maiden name'),
      geburtsort:                  col(row, headerMap, 'geburtsort', 'birthplace'),
      geburtsland:                 col(row, headerMap, 'geburtsland', 'birthcountry'),
      geschlecht:                  col(row, headerMap, 'geschlecht', 'gender', 'sex'),
      geburtsdatum:                normalisiereDatum(col(row, headerMap, 'geburtsdatum', 'geburtstag', 'birthdate', 'birthday')),
      staatsangehoerigkeitID:      col(row, headerMap, '1. staatsang.', 'staatsangehoerigkeit', 'staatsangehörigkeit', 'nationalität', 'nationality'),
      staatsangehoerigkeit2ID:     col(row, headerMap, '2. staatsang.', 'staatsangehoerigkeit2', 'zweitestaatsangehoerigkeit'),
      religionID:                  col(row, headerMap, 'konfession', 'religion', 'religionszugehörigkeit'),
      religionKuerzel:             col(row, headerMap, 'statistik krz konfession', 'religionskuerzel', 'konfessionskuerzel'),
      druckeKonfessionAufZeugnisse: col(row, headerMap, 'drucke konfession auf zeugnisse', 'druckekonfession'),
      religionanmeldung:           normalisiereDatum(col(row, headerMap, 'religionanmeldung', 'konfessionsanmeldung')),
      religionabmeldung:           normalisiereDatum(col(row, headerMap, 'religionabmeldung', 'konfessionsabmeldung')),
      // Herkunft / Migration
      hatMigrationshintergrund:    col(row, headerMap, 'migrationshintergrund', 'hatmigrationshintergrund'),
      zuzugsjahr:                  col(row, headerMap, 'zuzugsjahr', 'einwanderungsjahr'),
      verkehrspracheFamilie:       col(row, headerMap, 'verkehrssprache', 'familiensprache', 'muttersprache'),
      geburtslandVater:            col(row, headerMap, 'geburtslandvater', 'geburtsland vater'),
      geburtslandMutter:           col(row, headerMap, 'geburtslandmutter', 'geburtsland mutter'),
      // Adresse
      strassenname,
      hausnummer,
      hausnummerZusatz:            col(row, headerMap, 'hausnummernzusatz', 'hausnrz', 'adresszusatz'),
      plz:                         col(row, headerMap, 'plz', 'postleitzahl', 'postal code', 'zip'),
      ort:                         col(row, headerMap, 'ort', 'wohnort', 'stadt', 'city'),
      ortsteil:                    col(row, headerMap, 'ortsteil', 'stadtteil'),
      // Kontakt
      telefon:                     col(row, headerMap, 'telefon', 'tel', 'phone', 'telefonnummer'),
      telefonMobil:                col(row, headerMap, 'telefonmobil', 'mobiltelefon', 'handy', 'mobil', 'mobile'),
      email:                       col(row, headerMap, 'email', 'e-mail', 'mail', 'emailadresse'),
      emailSchule:                 col(row, headerMap, 'emailschule', 'schulmail', 'school email'),
      // Schulbezogen
      status:                      col(row, headerMap, 'status'),
      externeSchulNr:              col(row, headerMap, 'externeschulnr', 'schulnummer', 'schulnr'),
      beruf:                       col(row, headerMap, 'beruf', 'profession'),
      anmeldedatum:                normalisiereDatum(col(row, headerMap, 'anmeldedatum', 'anmeldung')),
      aufnahmedatum:               normalisiereDatum(col(row, headerMap, 'aufnahmedatum', 'aufnahme')),
      beginnBildungsgang:          normalisiereDatum(col(row, headerMap, 'beginnbildungsgang', 'beginn bildungsgang')),
      dauerBildungsgang:           col(row, headerMap, 'dauerbildungsgang', 'dauer bildungsgang'),
      klasse:                      col(row, headerMap, 'klasse', 'class', 'klassenbezeichnung'),
      jahrgang:                    col(row, headerMap, 'jahrgang', 'jahrgangsstufe', 'grade', 'jg', 'jgst'),
      schulgliederung:             col(row, headerMap, 'schulgliederung', 'gliederung', 'bildungsgang'),
      // Sonstiges
      hatMasernimpfnachweis:       col(row, headerMap, 'masernimpfnachweis', 'masernimpfung'),
      keineAuskunftAnDritte:       col(row, headerMap, 'keineauskunft', 'keineauskunftandritte', 'auskunftsperre'),
      erhaeltSchuelerBAFOEG:       col(row, headerMap, 'schuelerbafoeg', 'bafoeg'),
      erhaeltMeisterBAFOEG:        col(row, headerMap, 'meisterbafoeg'),
    }
  })
  const normalizeAlias = (k: string) => k.toLowerCase().replace(/[\s_-]/g, '')
  const unmappedHeaders = originalHeaders.filter(h => h && !SCHUELER_KNOWN_KEYS.has(normalizeAlias(h)))
  return { rows, unmappedHeaders }
}

export async function parseFloskelXlsx(file: File): Promise<FloskelImportRow[]> {
  const rows = extractRows(await readXlsxFile(file) as unknown)
  if (rows.length < 2) return []
  const headerMap = buildHeaderMap(rows[0])
  return rows.slice(1).map(row => ({
    _id: generateId(),
    _valid: true,
    _errors: [],
    _sent: false,
    kuerzel:         col(row, headerMap, 'kürzel', 'kuerzel', 'kz'),
    text:            col(row, headerMap, 'floskeltext', 'text', 'inhalt', 'beschreibung'),
    floskelgruppe:   col(row, headerMap, 'gruppe', 'floskelgruppe', 'fg'),
    idFloskelgruppe: col(row, headerMap, 'idfloskelgruppe', 'gruppeid', 'floskelgruppeid'),
    fach:            col(row, headerMap, 'fach'),
    jahrgang:        col(row, headerMap, 'jahrgang', 'jg', 'jahrgangsstufe'),
    niveau:          col(row, headerMap, 'niveau', 'niveaustufe'),
    sortierung:      col(row, headerMap, 'sortierung', 'sort'),
  }))
}

export async function parseLehrerXlsx(file: File): Promise<{ rows: LehrerImportRow[]; unmappedHeaders: string[] }> {
  const allRows = extractRows(await readXlsxFile(file) as unknown)
  if (allRows.length < 2) return { rows: [], unmappedHeaders: [] }
  const headerRow = allRows[0]
  const originalHeaders = headerRow.map(normalize)
  const headerMap = buildHeaderMap(headerRow)
  const normalizeAlias = (k: string) => k.toLowerCase().replace(/[\s_-]/g, '')
  const rows: LehrerImportRow[] = allRows.slice(1).map(row => {
    const rawData: Record<string, string> = {}
    originalHeaders.forEach((h, i) => { rawData[h] = normalize(row[i]) })
    return {
      _id: generateId(),
      _valid: true,
      _errors: [],
      _sent: false,
      _rawData: rawData,
      kuerzel: col(row, headerMap, 'kuerzel', 'kürzel', 'abbreviation', 'internkrz'),
      nachname: col(row, headerMap, 'nachname', 'name', 'familienname'),
      vorname: col(row, headerMap, 'vorname', 'firstname'),
      personalTyp: col(row, headerMap, 'personaltyp', 'typ', 'type') || 'LEHRKRAFT',
      anrede: col(row, headerMap, 'anrede', 'salutation'),
      titel: col(row, headerMap, 'titel', 'title'),
      amtsbezeichnung: col(row, headerMap, 'amtsbezeichnung', 'amtsbez'),
      geburtsdatum: normalisiereDatum(col(row, headerMap, 'geburtsdatum', 'geburtstag', 'birthdate')),
      geschlecht: col(row, headerMap, 'geschlecht', 'gender'),
      staatsangehoerigkeitID: col(row, headerMap, 'staatsangehoerigkeitID', '1.staatsang.', 'staatsangehoerigkeit', 'staatsangehörigkeit', 'nationalität', 'nationality', 'staatsang'),
      emailDienstlich: col(row, headerMap, 'dienstl.email', 'emaildienstlich', 'dienstlicheemail', 'dienstemail', 'email', 'e-mail', 'mail', 'emailadresse'),
      emailPrivat: col(row, headerMap, 'emailprivat', 'privateemail', 'mailprivat', 'emailprivate'),
      telefon: col(row, headerMap, 'tel.festnetz', 'telefon', 'phone', 'tel', 'festnetz'),
      telefonMobil: col(row, headerMap, 'telefonmobil', 'mobiltelefon', 'handy', 'mobil', 'mobile', 'tel.mobil'),
      istSichtbar: col(row, headerMap, 'istsichtbar', 'sichtbar', 'visible'),
      istRelevantFuerStatistik: col(row, headerMap, 'istrelevantfuerstatistik', 'statistik', 'relevantfuerstatistik', 'statistikrelevant', 'statistik-relevant'),
      strassenname: col(row, headerMap, 'straße', 'strasse', 'strassenname', 'street', 'adresse'),
      hausnummer: col(row, headerMap, 'hausnummer', 'hnr', 'hausnr'),
      hausnummerZusatz: col(row, headerMap, 'hausnummerzusatz', 'hausnrz', 'adresszusatz'),
      plz: col(row, headerMap, 'plz', 'postleitzahl', 'zip'),
      ort: col(row, headerMap, 'ort', 'wohnort', 'stadt', 'city'),
    }
  })
  const unmappedHeaders = originalHeaders.filter(h => h && !LEHRER_KNOWN_KEYS.has(normalizeAlias(h)))
  return { rows, unmappedHeaders }
}

export async function parseAnkreuzkompetenzXlsx(file: File): Promise<AnkreuzkompetenzImportRow[]> {
  const rows = extractRows(await readXlsxFile(file) as unknown)
  if (rows.length < 2) return []
  const headerMap = buildHeaderMap(rows[0])
  return rows.slice(1).map(row => ({
    _id: generateId(),
    _valid: true,
    _errors: [],
    _sent: false,
    text:            col(row, headerMap, 'text', 'floskeltext', 'ankreuzkompetenz', 'inhalt', 'beschreibung'),
    fach:            col(row, headerMap, 'fach', 'fachkuerzel'),
    jahrgang:        col(row, headerMap, 'jahrgang', 'jg', 'jahrgangsstufe', 'stufe', 'jahrgaenge'),
    abschnitt:       col(row, headerMap, 'abschnitt', 'hj', 'halbjahr'),
    istASV:          col(row, headerMap, 'istasv', 'asv', 'arbeitsundsozialverhalten'),
    istAktiv:        col(row, headerMap, 'istaktiv', 'aktiv'),
    istSichtbar:     col(row, headerMap, 'istsichtbar', 'sichtbar'),
    sortierung:      col(row, headerMap, 'sortierung', 'sort'),
    schulgliederung: col(row, headerMap, 'schulgliederung', 'gliederung'),
  }))
}
