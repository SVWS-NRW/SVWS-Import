import { parseJaNein } from '@/utils/jaNein'
import { getApiClient, getRootClient } from './apiClient'
import { toAppError } from './errorService'
import type { BenutzerRechte } from '@/models/Berechtigungen'
import type { SchuelerNeu, SchuelerImportRow } from '@/models/Schueler'
import type { LehrerStammdaten, LehrerImportRow } from '@/models/Lehrer'
import type { KlasseImportRow, KlasseDetails } from '@/models/Klassen'
import type { JahrgangImportRow, JahrgangDetails, JahrgangAsdKataloge } from '@/models/Jahrgaenge'
import type { FachImportRow, FachDetails } from '@/models/Faecher'
import type { SchuleStammdaten, Schuljahresabschnitt, AbschnittRichtung } from '@/models/Schule'
import { schuelerImportToApi, schuelerStammdatenUpdatePatch } from '@/models/Schueler'
import { lehrerImportToApi } from '@/models/Lehrer'
import { klasseImportToApi } from '@/models/Klassen'
import { jahrgangImportToApi } from '@/models/Jahrgaenge'
import { fachImportToApi } from '@/models/Faecher'
import type { ImportModule, MappedRow, ImportContext, EntityType, OrtKatalogEintrag, ReligionKatalogEintrag } from '@/models/ImportSchema'
import { betriebImportToApi, ansprechpartnerImportToApi, type BetriebImportRow, type BetriebDetails, type AnsprechpartnerImportRow } from '@/models/Betriebe'
import { ortsteilImportToApi, type OrtsteilImportRow, type OrtsteilDetails } from '@/models/Ortsteile'
import { ortImportToApi, type OrtImportRow, type OrtDetails } from '@/models/Orte'
import { loeseSchuelerZuordnung, ortsteilSchluessel, type SchuelerZuordnung, type SchuelerZuordnungKataloge } from '@/utils/schuelerZuordnung'
import { resolveWohnortId, resolveReligionId, resolveNationalitaetId, resolveVerkehrsspracheId, fetchSchulReligionen, fetchJahrgangAsdKataloge, fetchLernabschnittAsdKataloge } from './katalogService'
import type { Floskelgruppe, Floskel, FloskelApiPayload } from '@/models/Floskel'
import type { Teilleistungsart, TeilleistungsartDaten } from '@/models/Teilleistungsart'
import type { ErzieherStammdatenPayload, ErzieherStammdaten } from '@/models/SchuelerErzieher'
import type { Zustimmung } from '@/models/PersonImport'
import type { EintragArt, LehrerAbschnittsdaten } from '@/models/LehrerAbschnitt'
import type { LehramtAuftrag, LehrerLehramtEintrag, KatalogSchluessel } from '@/models/LehrerQualifikation'
import type { ImportDaten } from '@/models/SchuelerImportZeile'
import type {
  Ankreuzkompetenz,
  AnkreuzkompetenzCreatePayload,
  AnkreuzkompetenzJahrgangszuordnungPayload,
} from '@/models/Ankreuzkompetenz'

export type { Floskelgruppe, Floskel }
export type { Ankreuzkompetenz }

export async function fetchFloskelgruppen(): Promise<Floskelgruppe[]> {
  const response = await getApiClient().get('/schule/floskelgruppen')
  return Array.isArray(response.data) ? response.data : []
}

export async function fetchFloskeln(): Promise<Floskel[]> {
  const response = await getApiClient().get('/schule/floskeln')
  return Array.isArray(response.data) ? response.data : []
}

export async function deleteFloskelgruppen(ids: number[]): Promise<UploadResult> {
  try {
    await getApiClient().delete('/schule/floskelgruppen/delete/multiple', { data: ids })
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function deleteFloskeln(ids: number[]): Promise<UploadResult> {
  try {
    await getApiClient().delete('/schule/floskeln/delete/multiple', { data: ids })
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

// ── Teilleistungsarten ───────────────────────────────────────────────────────

export async function fetchTeilleistungsarten(): Promise<Teilleistungsart[]> {
  const response = await getApiClient().get<Teilleistungsart[]>('/teilleistungsarten')
  return Array.isArray(response.data) ? response.data : []
}

export async function createTeilleistungsart(daten: TeilleistungsartDaten): Promise<UploadResult> {
  try {
    const resp = await getApiClient().post<Teilleistungsart>('/teilleistungsarten', daten)
    return { success: true, id: resp.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function patchTeilleistungsart(id: number, patch: Partial<TeilleistungsartDaten>): Promise<UploadResult> {
  try {
    await getApiClient().patch(`/teilleistungsarten/${id}`, patch)
    return { success: true, id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface LoeschErgebnis {
  id: number
  success: boolean
  log?: string[]
}

/** Der Server meldet je ID, ob gelöscht wurde; verwendete Arten bleiben erhalten */
export async function deleteTeilleistungsarten(ids: number[]): Promise<LoeschErgebnis[]> {
  try {
    const response = await getApiClient().delete<LoeschErgebnis[]>('/teilleistungsarten', { data: ids })
    return Array.isArray(response.data) ? response.data : []
  } catch (error: unknown) {
    throw new Error(toAppError(error).messageUser)
  }
}

export interface FloskelgruppeCreatePayload {
  kuerzel: string
  bezeichnung: string
  idFloskelgruppenart: number
}

export async function createFloskelgruppe(payload: FloskelgruppeCreatePayload): Promise<UploadResult> {
  try {
    const response = await getApiClient().post('/schule/floskelgruppen/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function createFloskel(payload: FloskelApiPayload): Promise<UploadResult> {
  try {
    const response = await getApiClient().post('/schule/floskeln/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchAnkreuzkompetenzen(): Promise<Ankreuzkompetenz[]> {
  const response = await getApiClient().get('/schule/ankreuzkompetenzen')
  return Array.isArray(response.data) ? response.data : []
}

export async function createAnkreuzkompetenz(payload: AnkreuzkompetenzCreatePayload): Promise<UploadResult> {
  try {
    const response = await getApiClient().post('/schule/ankreuzkompetenzen/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    const appError = toAppError(error)
    return { success: false, error: appError.messageUser, errorDetail: appError.messageTechnical }
  }
}

export async function deleteAnkreuzkompetenzen(ids: number[]): Promise<UploadResult> {
  try {
    await getApiClient().delete('/schule/ankreuzkompetenzen/delete/multiple', { data: ids })
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function addAnkreuzkompetenzJahrgangszuordnungen(
  payload: AnkreuzkompetenzJahrgangszuordnungPayload[],
): Promise<UploadResult> {
  try {
    await getApiClient().post('/schule/ankreuzkompetenzen/jahrgangzuordnung/multiple', payload)
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function deleteAnkreuzkompetenzJahrgangszuordnungen(ids: number[]): Promise<UploadResult> {
  try {
    await getApiClient().delete('/schule/ankreuzkompetenzen/jahrgangzuordnung/delete/multiple', { data: ids })
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface UploadResult {
  success: boolean
  id?: number
  error?: string
  errorDetail?: string
  /** Was mit dem Eintrag geschehen ist, wenn ein Import anlegen, überschreiben und überspringen kann */
  aktion?: 'angelegt' | 'ueberschrieben' | 'uebersprungen'
}

interface SchuelerLernabschnitt {
  id: number
  wechselNr: number
  klassenID: number | null
}

export function buildKlassenMap(klassen: KlasseDetails[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const k of klassen) {
    if (k.kuerzel) map.set(k.kuerzel.trim().toLowerCase(), k.id)
  }
  return map
}

export function buildJahrgangJeKlasseMap(klassen: KlasseDetails[]): Map<number, number> {
  const map = new Map<number, number>()
  for (const k of klassen) {
    if (typeof k.idJahrgang === 'number') map.set(k.id, k.idJahrgang)
  }
  return map
}

export function buildJahrgaengeMap(jahrgaenge: JahrgangDetails[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const j of jahrgaenge) {
    if (j.kuerzel) map.set(j.kuerzel.trim().toLowerCase(), j.id)
    // kuerzelStatistik als Fallback (oft identisch, aber sicher)
    if (j.kuerzelStatistik) map.set(j.kuerzelStatistik.trim().toLowerCase(), j.id)
  }
  return map
}

// Endpunkte je Entitätstyp — hier neue Module eintragen wenn der SVWS-Endpunkt bekannt ist
const ENTITY_ENDPOINTS: Partial<Record<EntityType, string>> = {
  schueler: '/schueler/create',
  lehrer:   '/lehrer/create',
  klassen:   '/klassen/create',
  jahrgaenge: '/jahrgaenge/create',
  faecher: '/faecher/create',
}

/** Wirft bei Fehlern, damit der Aufrufer die Ursache (401, Netzwerk, …) unterscheiden kann. */
export async function testConnection(): Promise<void> {
  await getApiClient().get('/lehrer')
}

export async function fetchBenutzerRechte(): Promise<BenutzerRechte> {
  const response = await getApiClient().get<BenutzerRechte>('/benutzer/angemeldet/daten')
  return response.data
}

export interface ConnectionDiagnosis {
  message: string
  /** URL, die der Nutzer im Browser öffnen kann, um das Server-Zertifikat zu prüfen bzw. zu akzeptieren */
  certCheckUrl?: string
}

/**
 * Grenzt einen Netzwerkfehler ohne HTTP-Antwort (axios ERR_NETWORK) weiter ein.
 * Browser verraten JavaScript nicht, ob ein TLS-Fehler vorlag. Ein no-cors-Request
 * scheitert aber nur, wenn keine Verbindung zustande kommt (Server nicht erreichbar
 * oder Zertifikat nicht vertrauenswürdig) – nicht bei CORS-Problemen.
 */
export async function diagnoseConnectionError(baseUrl: string): Promise<ConnectionDiagnosis> {
  const isHttps = baseUrl.toLowerCase().startsWith('https://')

  if (window.location.protocol === 'https:' && !isHttps) {
    return {
      message: 'Die App läuft über HTTPS, der SVWS-Server aber über HTTP. Der Browser blockiert solche Verbindungen. ' +
        'Bitte die Server-URL mit https:// angeben.',
    }
  }

  const statusUrl = `${baseUrl}/status/alive`
  let reachable: boolean
  try {
    await fetch(statusUrl, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(10000) })
    reachable = true
  } catch {
    reachable = false
  }

  if (reachable) {
    return {
      message: 'Der SVWS-Server ist erreichbar, der Browser hat die Anfrage aber blockiert (z. B. CORS). ' +
        'Details stehen in der Browser-Konsole (F12).',
    }
  }

  if (isHttps) {
    return {
      message: 'Keine Verbindung zum SVWS-Server. Häufigste Ursache: Der Browser vertraut dem Zertifikat des Servers nicht ' +
        '(z. B. selbstsigniertes Zertifikat). Öffnen Sie den folgenden Link, bestätigen Sie die Sicherheitswarnung ' +
        '(„Erweitert“ → „Weiter zu … (unsicher)“) und verbinden Sie sich danach erneut. ' +
        'Erscheint keine Warnung und keine Seite, ist der Server unter dieser Adresse nicht erreichbar.',
      certCheckUrl: statusUrl,
    }
  }

  return { message: 'Server nicht erreichbar – Adresse, Port und Netzwerkverbindung prüfen' }
}

/**
 * Schickt eine gemappte Zeile über das jeweilige Modul-Schema an den SVWS-Server.
 * Verwendet module.toApiPayload() zur Transformation und leitet an den richtigen Endpunkt.
 */
export async function sendMappedRow(
  module: ImportModule,
  row: MappedRow,
  context: ImportContext,
): Promise<UploadResult> {
  if (module.sende) {
    try {
      return await module.sende(row, context)
    } catch (error: unknown) {
      return { success: false, error: toAppError(error).messageUser }
    }
  }
  if (!module.toApiPayload) {
    return { success: false, error: `Modul "${module.id}" hat keine toApiPayload-Funktion` }
  }
  const endpoint = ENTITY_ENDPOINTS[module.entityType]
  if (!endpoint) {
    return { success: false, error: `Kein API-Endpunkt für Entitätstyp "${module.entityType}" konfiguriert` }
  }
  try {
    // Vor dem Anlegen auflösen, damit kein Schüler mit unvollständigen Angaben entsteht
    let zuordnung: SchuelerZuordnung | undefined
    if (module.entityType === 'schueler') {
      const str = (key: string) => String(row[key] ?? '').trim()
      zuordnung = loeseSchuelerZuordnung(
        {
          plz: str('plz'), ort: str('ort'), ortsteil: str('ortsteil'),
          schulgliederung: str('schulgliederung'), klasse: str('klasse'), jahrgang: str('jahrgang'),
        },
        context.kataloge ?? {},
      )
      if (zuordnung.fehler.length > 0) return { success: false, error: zuordnung.fehler.join('; ') }
    }

    const payload = module.toApiPayload(row, context)
    const response = await getApiClient().post(endpoint, payload)
    const newId: number = response.data?.id

    if (zuordnung && newId) {
      await patchSchuelerAfterCreate(newId, row, context, zuordnung)
    }

    return { success: true, id: newId }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/**
 * Baut die ID-Felder für Staatsangehörigkeit, Geburtsländer und Verkehrssprache
 * des SchuelerStammdaten-Patches. Felder ohne Katalog-Treffer fehlen im Ergebnis.
 */
function herkunftIdPatch(
  str: (key: string) => string,
  nationalitaetenById: Map<string, number> | undefined,
  verkehrssprachenById: Map<string, number> | undefined,
): Record<string, number> {
  const patch: Record<string, number> = {}
  const setId = (field: string, id: number | null) => { if (id !== null) patch[field] = id }
  const natId = (key: string) => resolveNationalitaetId(nationalitaetenById, str(key))
  setId('idStaatsangehoerigkeit',  natId('staatsangehoerigkeitID'))
  setId('idStaatsangehoerigkeit2', natId('staatsangehoerigkeit2ID'))
  setId('idGeburtsland',           natId('geburtsland'))
  setId('idGeburtslandVater',      natId('geburtslandVater'))
  setId('idGeburtslandMutter',     natId('geburtslandMutter'))
  setId('idVerkehrspracheFamilie', resolveVerkehrsspracheId(verkehrssprachenById, str('verkehrspracheFamilie')))
  return patch
}

async function patchSchuelerAfterCreate(
  newId: number,
  row: MappedRow,
  context: ImportContext,
  zuordnung: SchuelerZuordnung,
): Promise<void> {
  const str = (key: string) => String(row[key] ?? '').trim()

  // ── Stammdaten-Patch ───────────────────────────────────────────────────────
  const stammdatenPatch: Record<string, unknown> = {}
  if (str('geburtsname'))  stammdatenPatch.geburtsname  = str('geburtsname')
  if (str('geburtsort'))   stammdatenPatch.geburtsort   = str('geburtsort')
  if (str('strassenname')) stammdatenPatch.strassenname = str('strassenname')
  if (str('hausnummer'))   stammdatenPatch.hausnummer   = str('hausnummer')
  if (str('telefon'))      stammdatenPatch.telefon      = str('telefon')
  if (str('email'))        stammdatenPatch.emailPrivat  = str('email')

  // Staatsangehörigkeit, Geburtsland und Verkehrssprache erwartet die API als Katalog-IDs;
  // nicht auflösbare Werte werden weggelassen (ein String würde mit 400 abgelehnt)
  Object.assign(stammdatenPatch, herkunftIdPatch(
    str,
    context.kataloge?.nationalitaetenById,
    context.kataloge?.verkehrssprachenById,
  ))

  // Herkunft / Migration
  if (str('zuzugsjahr'))         stammdatenPatch.zuzugsjahr         = parseInt(str('zuzugsjahr'), 10) || null

  const hasMigrationData = !!(str('zuzugsjahr') || str('geburtsland') || str('verkehrspracheFamilie') || str('geburtslandVater') || str('geburtslandMutter'))
  if (hasMigrationData) {
    stammdatenPatch.hatMigrationshintergrund = true
  } else {
    const migration = parseJaNein(str('hatMigrationshintergrund'))
    if (migration !== null) stammdatenPatch.hatMigrationshintergrund = migration
  }

  Object.assign(stammdatenPatch, zuordnung.adresse)

  if (context.kataloge?.religionen) {
    const religionID = resolveReligionId(
      context.kataloge.religionen,
      str('religionKuerzel'),
      str('religionID'),
    )
    if (religionID !== null) stammdatenPatch.religionID = religionID
  }

  if (Object.keys(stammdatenPatch).length > 0) {
    await getApiClient().patch(`/schueler/${newId}/stammdaten`, stammdatenPatch)
  }

  // ── Lernabschnitt ──────────────────────────────────────────────────────────
  if (context.idSchuljahresabschnitt) {
    const schreibeLernabschnitt = await bereiteSchuelerLernabschnittVor(
      newId, context.idSchuljahresabschnitt, zuordnung, context.kataloge?.jahrgangJeKlasse)
    await schreibeLernabschnitt()
  }
}

// ── Veraltete, typenspezifische Funktionen (für SchuelerView / LehrerView) ──

/** Kataloge, mit denen Klartextwerte einer Schülerzeile in IDs aufgelöst werden */
export interface SchuelerKataloge extends SchuelerZuordnungKataloge {
  religionen?: Map<string, ReligionKatalogEintrag>
  /** ID der Klasse → ID ihres Jahrgangs, zum Anlegen fehlender Lernabschnitte */
  jahrgangJeKlasse?: Map<number, number>
  nationalitaetenById?: Map<string, number>
  verkehrssprachenById?: Map<string, number>
}

/** Ortsteile und Schulgliederungen; was nicht ladbar ist, bleibt undefined und wird je betroffener Zeile gemeldet */
export async function ladeSchuelerZuordnungKataloge(): Promise<Pick<SchuelerZuordnungKataloge, 'ortsteile' | 'schulgliederungen'>> {
  const [ortsteile, asd] = await Promise.allSettled([fetchOrtsteile(), fetchLernabschnittAsdKataloge()])
  const ergebnis: Pick<SchuelerZuordnungKataloge, 'ortsteile' | 'schulgliederungen'> = {}
  if (ortsteile.status === 'fulfilled') {
    ergebnis.ortsteile = new Map()
    for (const ot of ortsteile.value) {
      if (ot.ortsteil && ot.idOrt !== null) ergebnis.ortsteile.set(ortsteilSchluessel(ot.idOrt, ot.ortsteil), ot.id)
    }
  }
  if (asd.status === 'fulfilled') ergebnis.schulgliederungen = asd.value.schulgliederungen
  return ergebnis
}

/** Stammdaten über die Grunddaten hinaus (Adresse, Kontakt, Religion, Herkunft); leere Werte werden nicht gesendet */
function schuelerZusatzPatch(row: SchuelerImportRow, k: SchuelerKataloge): Record<string, unknown> {
  const stammdatenPatch: Record<string, unknown> = {}
  // Personaldaten
  if (row.geburtsname)              stammdatenPatch.geburtsname             = row.geburtsname
  if (row.geburtsort)               stammdatenPatch.geburtsort              = row.geburtsort
  // Staatsangehörigkeit, Geburtsländer, Verkehrssprache als Katalog-IDs
  const rowStr = (key: string) => String(row[key as keyof SchuelerImportRow] ?? '').trim()
  Object.assign(stammdatenPatch, herkunftIdPatch(rowStr, k.nationalitaetenById, k.verkehrssprachenById))
  const drucke = parseJaNein(row.druckeKonfessionAufZeugnisse)
  if (drucke !== null)              stammdatenPatch.druckeKonfessionAufZeugnisse = drucke
  if (row.religionanmeldung)        stammdatenPatch.religionanmeldung       = row.religionanmeldung
  if (row.religionabmeldung)        stammdatenPatch.religionabmeldung       = row.religionabmeldung
  // Herkunft / Migration
  if (row.zuzugsjahr)               stammdatenPatch.zuzugsjahr              = parseInt(row.zuzugsjahr, 10) || null
  // hatMigrationshintergrund: true wenn Herkunftsfelder gesetzt, sonst expliziten Wert nehmen
  const hasMigrationData = !!(row.zuzugsjahr || row.geburtsland || row.verkehrspracheFamilie || row.geburtslandVater || row.geburtslandMutter)
  if (hasMigrationData) {
    stammdatenPatch.hatMigrationshintergrund = true
  } else {
    const migration = parseJaNein(row.hatMigrationshintergrund)
    if (migration !== null) stammdatenPatch.hatMigrationshintergrund = migration
  }
  // Adresse
  if (row.strassenname)             stammdatenPatch.strassenname            = row.strassenname
  if (row.hausnummer)               stammdatenPatch.hausnummer              = row.hausnummer
  if (row.hausnummerZusatz)         stammdatenPatch.hausnummerZusatz        = row.hausnummerZusatz
  // Kontakt
  if (row.telefon)                  stammdatenPatch.telefon                 = row.telefon
  if (row.telefonMobil)             stammdatenPatch.telefonMobil            = row.telefonMobil
  if (row.email)                    stammdatenPatch.emailPrivat             = row.email
  if (row.emailSchule)              stammdatenPatch.emailSchule             = row.emailSchule
  // Sonstiges
  if (row.externeSchulNr)           stammdatenPatch.externeSchulNr          = row.externeSchulNr
  if (row.beruf)                    stammdatenPatch.beruf                   = row.beruf
  const masern = parseJaNein(row.hatMasernimpfnachweis)
  if (masern !== null)              stammdatenPatch.hatMasernimpfnachweis   = masern
  const keineAuskunft = parseJaNein(row.keineAuskunftAnDritte)
  if (keineAuskunft !== null)       stammdatenPatch.keineAuskunftAnDritte   = keineAuskunft
  const bafoeg = parseJaNein(row.erhaeltSchuelerBAFOEG)
  if (bafoeg !== null)              stammdatenPatch.erhaeltSchuelerBAFOEG   = bafoeg
  const meisterBafoeg = parseJaNein(row.erhaeltMeisterBAFOEG)
  if (meisterBafoeg !== null)       stammdatenPatch.erhaeltMeisterBAFOEG    = meisterBafoeg

  if (k.religionen) {
    const religionID = resolveReligionId(k.religionen, row.religionKuerzel, row.religionID)
    if (religionID !== null) stammdatenPatch.religionID = religionID
  }
  return stammdatenPatch
}

/**
 * Bereitet Klasse, Jahrgang und Schulgliederung für den Lernabschnitt des gewählten Schuljahresabschnitts vor.
 * Fehlt der Lernabschnitt, wird er angelegt. Das Schreiben übernimmt die zurückgegebene Funktion, damit
 * vorher feststeht, ob es möglich ist. Wirft, wenn nicht.
 */
async function bereiteSchuelerLernabschnittVor(
  idSchueler: number,
  idSchuljahresabschnitt: number,
  zuordnung: SchuelerZuordnung,
  jahrgangJeKlasse: Map<number, number> | undefined,
): Promise<() => Promise<void>> {
  const { klassenID, jahrgangID, idSchulgliederung } = zuordnung
  const daten: Record<string, unknown> = {}
  if (klassenID !== undefined) daten.klassenID = klassenID
  if (jahrgangID !== undefined) daten.jahrgangID = jahrgangID
  if (idSchulgliederung !== undefined) daten.idSchulgliederung = idSchulgliederung
  if (Object.keys(daten).length === 0) return async () => {}

  const pruefe = (result: UploadResult) => {
    if (!result.success) throw new Error(result.error)
  }
  const vorhandene = await fetchLernabschnittsdaten(idSchueler, idSchuljahresabschnitt)
  const vorhanden = vorhandene.find(la => la.wechselNr === 0) ?? vorhandene[0]
  if (vorhanden) return async () => pruefe(await patchLernabschnittsdaten(vorhanden.id, daten))

  const jahrgangNeu = jahrgangID ?? (klassenID === undefined ? undefined : jahrgangJeKlasse?.get(klassenID))
  if (jahrgangNeu === undefined) {
    throw new Error('Lernabschnitt fehlt und kann nicht angelegt werden: Jahrgang angeben oder eine Klasse, der ein Jahrgang zugeordnet ist')
  }
  return async () => pruefe(await createLernabschnittsdaten(idSchueler, idSchuljahresabschnitt, { ...daten, jahrgangID: jahrgangNeu }))
}

export async function createSchueler(
  row: SchuelerImportRow,
  idSchuljahresabschnitt: number,
  kataloge: SchuelerKataloge,
): Promise<UploadResult> {
  try {
    const zuordnung = loeseSchuelerZuordnung(row, kataloge)
    if (zuordnung.fehler.length > 0) return { success: false, error: zuordnung.fehler.join('; ') }

    const payload: SchuelerNeu = schuelerImportToApi(row, idSchuljahresabschnitt)
    const response = await getApiClient().post('/schueler/create', payload)
    const newId: number = response.data.id

    const stammdatenPatch = { ...schuelerZusatzPatch(row, kataloge), ...zuordnung.adresse }
    if (Object.keys(stammdatenPatch).length > 0) {
      await getApiClient().patch(`/schueler/${newId}/stammdaten`, stammdatenPatch)
    }
    const schreibeLernabschnitt = await bereiteSchuelerLernabschnittVor(
      newId, idSchuljahresabschnitt, zuordnung, kataloge.jahrgangJeKlasse)
    await schreibeLernabschnitt()

    return { success: true, id: newId }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/** Überschreibt einen vorhandenen Schüler mit den nicht leeren Werten der Zeile */
export async function updateSchueler(
  idSchueler: number,
  row: SchuelerImportRow,
  idSchuljahresabschnitt: number,
  kataloge: SchuelerKataloge,
): Promise<UploadResult> {
  try {
    // Der bisherige Wohnort entscheidet, was mit dem vorhandenen Ortsteil geschieht
    let vorhanden: { wohnortID: number | null } = { wohnortID: null }
    if ([row.plz, row.ort, row.ortsteil].some(v => v?.trim())) {
      const response = await getApiClient().get<{ wohnortID?: number | null }>(`/schueler/${idSchueler}/stammdaten`)
      vorhanden = { wohnortID: response.data.wohnortID ?? null }
    }
    const zuordnung = loeseSchuelerZuordnung(row, kataloge, vorhanden)
    if (zuordnung.fehler.length > 0) return { success: false, error: zuordnung.fehler.join('; ') }

    // Vor den Stammdaten vorbereiten: scheitert das, bleibt der Schüler unverändert
    const schreibeLernabschnitt = await bereiteSchuelerLernabschnittVor(
      idSchueler, idSchuljahresabschnitt, zuordnung, kataloge.jahrgangJeKlasse)

    const patch = { ...schuelerStammdatenUpdatePatch(row), ...schuelerZusatzPatch(row, kataloge), ...zuordnung.adresse }
    if (Object.keys(patch).length > 0) {
      await getApiClient().patch(`/schueler/${idSchueler}/stammdaten`, patch)
    }
    try {
      await schreibeLernabschnitt()
    } catch (error: unknown) {
      return { success: false, error: `Stammdaten geändert, Lernabschnitt nicht gespeichert: ${toAppError(error).messageUser}` }
    }
    return { success: true, id: idSchueler }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function createLehrer(
  row: LehrerImportRow,
  nationalitaetenById?: Map<string, number>,
  orteKatalog?: Map<string, OrtKatalogEintrag>,
): Promise<UploadResult> {
  try {
    const payload: LehrerStammdaten = lehrerImportToApi(row)
    if (row.staatsangehoerigkeitID) {
      const id = resolveNationalitaetId(nationalitaetenById, row.staatsangehoerigkeitID)
      if (id !== null) payload.idStaatsangehoerigkeit = id
    }
    if (orteKatalog) {
      payload.wohnortID = resolveWohnortId(orteKatalog, row.plz, row.ort)
    }
    const response = await getApiClient().post('/lehrer/create', payload)
    return { success: true, id: response.data.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface LehrkraftListEntry {
  id: number
  kuerzel: string
  nachname: string
  vorname: string
}

export async function fetchLehrkraefte(): Promise<LehrkraftListEntry[]> {
  const response = await getApiClient().get('/lehrer')
  return Array.isArray(response.data) ? response.data : []
}

/** Lädt die Jahrgänge der Schule und ergänzt kuerzelStatistik über idJahrgangStatistik aus dem ASD-Katalog. */
export async function fetchJahrgaenge(): Promise<JahrgangDetails[]> {
  const response = await getApiClient().get('/jahrgaenge')
  const jahrgaenge: JahrgangDetails[] = Array.isArray(response.data) ? response.data : []
  try {
    const { jahrgangKuerzelById } = await fetchJahrgangAsdKataloge()
    for (const j of jahrgaenge) {
      if (typeof j.idJahrgangStatistik === 'number') {
        j.kuerzelStatistik = jahrgangKuerzelById.get(j.idJahrgangStatistik) ?? null
      }
    }
  } catch { /* Katalog nicht verfügbar → Abgleich nur über kuerzel */ }
  return jahrgaenge
}

export async function createJahrgang(row: JahrgangImportRow, kataloge: JahrgangAsdKataloge): Promise<UploadResult> {
  try {
    const payload = jahrgangImportToApi(row, kataloge)
    const response = await getApiClient().post('/jahrgaenge/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchFaecher(): Promise<FachDetails[]> {
  const response = await getApiClient().get('/faecher')
  return Array.isArray(response.data) ? response.data : []
}

export async function createFach(row: FachImportRow): Promise<UploadResult> {
  try {
    const payload = fachImportToApi(row)
    const response = await getApiClient().post('/faecher/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchBetriebe(): Promise<BetriebDetails[]> {
  const response = await getApiClient().get('/schule/betriebe')
  return Array.isArray(response.data) ? response.data : []
}

export async function fetchBetriebsartenById(): Promise<Map<number, string>> {
  const response = await getApiClient().get<{ id: number; bezeichnung?: string | null }[]>('/schule/betriebsarten')
  const map = new Map<number, string>()
  for (const b of Array.isArray(response.data) ? response.data : []) {
    if (b.id && b.bezeichnung) map.set(b.id, b.bezeichnung)
  }
  return map
}

export async function createBetrieb(
  row: BetriebImportRow,
  orteMap?: Map<string, OrtKatalogEintrag>,
): Promise<UploadResult> {
  try {
    const payload = betriebImportToApi(row)
    const idOrt = orteMap ? resolveWohnortId(orteMap, row.plz ?? '', row.ort ?? '') : null
    const response = await getApiClient().post('/schule/betriebe/create', payload)
    const newId: number = response.data?.id
    if (newId) {
      try {
        await patchBetriebAfterCreate(newId, row, idOrt)
      } catch (error: unknown) {
        // Betrieb ist angelegt, nur Adresse oder Ort fehlen
        return { success: false, id: newId, error: `Betrieb angelegt, Adresse/Ort fehlgeschlagen – ${toAppError(error).messageUser}` }
      }
    }
    return { success: true, id: newId }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

async function patchBetriebAfterCreate(
  id: number,
  row: BetriebImportRow,
  idOrt: number | null,
): Promise<void> {
  const patch: Record<string, unknown> = {}
  if (row.strasse?.trim())           patch.strasse           = row.strasse.trim()
  if (row.hausnummer?.trim())        patch.hausnummer        = row.hausnummer.trim()
  if (row.hausnummerZusatz?.trim())  patch.hausnummerZusatz  = row.hausnummerZusatz.trim()
  if (idOrt !== null)                patch.idOrt             = idOrt
  if (Object.keys(patch).length > 0) {
    await getApiClient().patch(`/schule/betriebe/${id}`, patch)
  }
}

export async function createAnsprechpartner(row: AnsprechpartnerImportRow, idBetrieb: number): Promise<UploadResult> {
  try {
    const payload = ansprechpartnerImportToApi(row, idBetrieb)
    const response = await getApiClient().post('/schule/betriebe-ansprechpartner/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchSchuleStammdaten(): Promise<SchuleStammdaten> {
  const response = await getApiClient().get('/schule/stammdaten')
  return response.data
}

/** Ändert die Stammdaten der Schule; der Patch enthält nur die geänderten Attribute */
export async function patchSchuleStammdaten(patch: Record<string, unknown>): Promise<UploadResult> {
  try {
    await getApiClient().patch('/schule/stammdaten', patch)
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/** Setzt den aktuellen Abschnitt der Schule. Der Server prüft die ID nicht, nur vorhandene übergeben. */
export async function setzeAktuellenSchuljahresabschnitt(idSchuljahresabschnitt: number): Promise<void> {
  await getApiClient().patch('/schule/stammdaten', { idSchuljahresabschnitt })
}

export interface AbschnittErgebnis {
  success: boolean
  abschnitt?: Schuljahresabschnitt
  error?: string
}

/**
 * Legt ab SVWS-Server 1.6 den Abschnitt vor dem ersten bzw. nach dem letzten vorhandenen an.
 * Schuljahr, Abschnitt und Verknüpfung bestimmt der Server. Ein Löschen bietet die API nicht.
 */
export async function createSchuljahresabschnitt(richtung: AbschnittRichtung): Promise<AbschnittErgebnis> {
  try {
    const response = await getApiClient().post<Schuljahresabschnitt>(`/schule/schuljahresabschnitte/${richtung}`)
    return { success: true, abschnitt: response.data }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchKlassenDetails(idSchuljahresabschnitt: number): Promise<KlasseDetails[]> {
  const response = await getApiClient().get(`/klassen/details/abschnitt/${idSchuljahresabschnitt}`)
  return Array.isArray(response.data) ? response.data : []
}

export async function createKlasse(row: KlasseImportRow, idSchuljahresabschnitt: number): Promise<UploadResult> {
  try {
    const payload = klasseImportToApi(row, idSchuljahresabschnitt)
    const response = await getApiClient().post('/klassen/create', payload)
    const newId: number = response.data?.id
    if (newId && row.idKlassenlehrer !== null) {
      try {
        await getApiClient().patch(`/klassen/${newId}`, { klassenLeitungen: [row.idKlassenlehrer] })
      } catch (error: unknown) {
        // Klasse ist angelegt, nur die Klassenleitung fehlt
        return { success: false, id: newId, error: `Klasse angelegt, Klassenleitung fehlgeschlagen – ${toAppError(error).messageUser}` }
      }
    }
    return { success: true, id: newId }
  } catch (error: unknown) {
    return { success: false, error: `Anlegen fehlgeschlagen – ${toAppError(error).messageUser}` }
  }
}

export async function fetchOrtsteile(): Promise<OrtsteilDetails[]> {
  const response = await getApiClient().get('/ortsteile')
  return Array.isArray(response.data) ? response.data : []
}

export async function createOrtsteil(
  row: OrtsteilImportRow,
  orteMap?: Map<string, OrtKatalogEintrag>,
): Promise<UploadResult> {
  try {
    const ortId = orteMap ? resolveWohnortId(orteMap, row.plz, row.ort) : null
    if (ortId === null) {
      return { success: false, error: `Ort nicht im Katalog gefunden (PLZ "${row.plz}", Ort "${row.ort}")` }
    }
    const payload = ortsteilImportToApi(row, ortId)
    const response = await getApiClient().post('/ortsteile/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchOrteDetails(): Promise<OrtDetails[]> {
  const response = await getApiClient().get('/orte')
  return Array.isArray(response.data) ? response.data : []
}

export async function createOrt(row: Pick<OrtImportRow, 'plz' | 'ort' | 'kreis'>): Promise<UploadResult> {
  try {
    const response = await getApiClient().post('/orte/create', ortImportToApi(row))
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchOrteById(): Promise<Map<number, OrtKatalogEintrag>> {
  const response = await getApiClient().get<OrtKatalogEintrag[]>('/orte')
  const map = new Map<number, OrtKatalogEintrag>()
  for (const entry of response.data) {
    if (entry.id) map.set(entry.id, entry)
  }
  return map
}

export async function fetchReligionenById(): Promise<Map<number, ReligionKatalogEintrag>> {
  const map = new Map<number, ReligionKatalogEintrag>()
  for (const entry of await fetchSchulReligionen()) {
    if (entry.id) map.set(entry.id, entry)
  }
  return map
}

export async function fetchSchulenById(): Promise<Map<number, string>> {
  const response = await getApiClient().get<SchulEintrag[]>('/schule/schulen')
  const map = new Map<number, string>()
  for (const s of response.data) {
    if (s.id && s.schulnummerStatistik) map.set(s.id, s.schulnummerStatistik)
  }
  return map
}

export async function fetchJahrgaengeById(): Promise<Map<number, string>> {
  const response = await getApiClient().get<{ id: number; kuerzel?: string | null }[]>('/jahrgaenge')
  const map = new Map<number, string>()
  for (const j of response.data) {
    if (j.id && j.kuerzel) map.set(j.id, j.kuerzel)
  }
  return map
}

export async function fetchEinschulungsartenById(): Promise<Map<number, string>> {
  const response = await getApiClient().get<{ id: number; text: string }[]>('/schule/allgemein/einschulungsarten')
  const map = new Map<number, string>()
  for (const e of response.data) {
    if (e.id && e.text) map.set(e.id, e.text)
  }
  return map
}

export async function fetchUebergangsempfehlungenById(): Promise<Map<number, string>> {
  const response = await getApiClient().get<{ id: number; text: string }[]>('/schueler/allgemein/uebergangsempfehlung')
  const map = new Map<number, string>()
  for (const e of response.data) {
    if (e.id && e.text) map.set(e.id, e.text)
  }
  return map
}

export async function fetchKindergartenbesuchsdauerById(): Promise<Map<number, string>> {
  const response = await getApiClient().get<{ id: number; text: string }[]>('/schule/allgemein/kindergartenbesuch')
  const map = new Map<number, string>()
  for (const e of response.data) {
    if (e.id && e.text) map.set(e.id, e.text)
  }
  return map
}

export async function fetchKindergartenById(): Promise<Map<number, string>> {
  const response = await getApiClient().get<{ id: number; bezeichnung: string }[]>('/kindergaerten')
  const map = new Map<number, string>()
  for (const k of response.data) {
    if (k.id && k.bezeichnung) map.set(k.id, k.bezeichnung)
  }
  return map
}

export async function fetchForExport(endpoint: string): Promise<Record<string, unknown>[]> {
  const response = await getApiClient().get(endpoint)
  return Array.isArray(response.data) ? response.data : []
}

/** Lädt einen Katalog unverändert; 404 („keine Einträge“) ergibt eine leere Liste */
export async function fetchKatalog(endpoint: string): Promise<unknown[]> {
  try {
    const response = await getApiClient().get(endpoint)
    return Array.isArray(response.data) ? response.data : []
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return []
    throw new Error(toAppError(error).messageUser)
  }
}

/** Version des verbundenen SVWS-Servers (z. B. „1.5.0“) */
export async function fetchServerVersion(): Promise<string> {
  const response = await getRootClient().get('/status/version')
  return typeof response.data === 'string' ? response.data : String(response.data ?? '')
}

/** Lädt eine Datei des SVWS-Servers (z. B. /openapi/server.json) unverändert als Blob */
export async function fetchServerDatei(pfad: string): Promise<Blob> {
  try {
    const response = await getRootClient().get(pfad, { responseType: 'blob', timeout: 120000 })
    return response.data as Blob
  } catch (error: unknown) {
    throw new Error(toAppError(error).messageUser)
  }
}

export interface SchuelerAuswahl {
  id: number
  nachname: string
  vorname: string
  status: number
  idKlasse?: number
  klasse?: string
  jahrgang?: string
  [key: string]: unknown
}

export async function enrichRecords(
  records: Array<Record<string, unknown>>,
  endpointFns: Array<(id: number) => string>,
  onProgress: (done: number, total: number) => void,
  concurrency = 15,
): Promise<Record<string, unknown>[]> {
  const client = getApiClient()
  const results: Record<string, unknown>[] = new Array(records.length)
  let cursor = 0
  let done = 0

  async function work(): Promise<void> {
    while (cursor < records.length) {
      const i = cursor++
      const record = records[i]
      const enrichments = await Promise.all(
        endpointFns.map(fn =>
          client.get(fn(record.id as number))
            .then(r => r.data as Record<string, unknown>)
            .catch(() => ({} as Record<string, unknown>)),
        ),
      )
      results[i] = Object.assign({}, record, ...enrichments)
      onProgress(++done, records.length)
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, records.length) }, work))
  return results
}

export async function enrichSchueler(
  students: SchuelerAuswahl[],
  endpointFns: Array<(id: number) => string>,
  onProgress: (done: number, total: number) => void,
  concurrency = 15,
): Promise<Record<string, unknown>[]> {
  return enrichRecords(students as Array<Record<string, unknown>>, endpointFns, onProgress, concurrency)
}

export async function fetchSchuelerAuswahlliste(abschnittId: number): Promise<SchuelerAuswahl[]> {
  const response = await getApiClient().get(`/schueler/abschnitt/${abschnittId}/auswahlliste`, {
    params: { _t: Date.now() },
  })
  const raw = response.data

  // Response is { schueler: [...], klassen: [...], ... }, not a plain array
  const schueler: SchuelerAuswahl[] = Array.isArray(raw?.schueler) ? raw.schueler : (Array.isArray(raw) ? raw : [])

  const klassenMap = new Map<number, string>()
  if (Array.isArray(raw?.klassen)) {
    for (const k of raw.klassen as { id: number; kuerzel: string }[]) {
      if (k.id && k.kuerzel) klassenMap.set(k.id, k.kuerzel)
    }
  }

  // idKlasse -1 = keine Klasse zugeordnet
  return schueler.map(s => ({
    ...s,
    klasse: klassenMap.get(s.idKlasse as number) ?? (s.idKlasse != null && s.idKlasse >= 0 ? String(s.idKlasse) : ''),
  }))
}

export async function fetchLernabschnittId(
  schuelerId: number,
  idSchuljahresabschnitt: number,
): Promise<number | null> {
  const resp = await getApiClient().get<SchuelerLernabschnitt[]>(
    `/schueler/lernabschnittsdaten/${schuelerId}/${idSchuljahresabschnitt}`,
  )
  const la = resp.data.find(l => l.wechselNr === 0) ?? resp.data[0]
  return la?.id ?? null
}

export interface LeistungsdatenCreatePayload {
  lernabschnittID: number
  fachID: number
  kursart: string           // Kursart-Kürzel, z.B. "PUK", "GK", "LK"
  lehrerID: number | null
  wochenstunden: number | null
  aufZeugnis: boolean
}

export async function createLeistungsdaten(
  payload: LeistungsdatenCreatePayload,
): Promise<UploadResult> {
  try {
    // Null-Felder nicht mitsenden — Server lehnt unbekannte/leere optionale Felder ab
    const body: Record<string, unknown> = {
      lernabschnittID: payload.lernabschnittID,
      fachID: payload.fachID,
      kursart: payload.kursart,
      aufZeugnis: payload.aufZeugnis,
    }
    if (payload.lehrerID !== null) body.lehrerID = payload.lehrerID
    if (payload.wochenstunden !== null) body.wochenstunden = payload.wochenstunden

    const resp = await getApiClient().post('/schueler/leistungsdaten/create', body)
    return { success: true, id: resp.data?.id }
  } catch (error) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface KursCreatePayload {
  idSchuljahresabschnitt: number
  kuerzel: string
  idJahrgaenge: number[]
  idFach: number
  idLehrer: number | null
  kursartAllg: string
  sortierung: number
  istSichtbar: boolean
  schienen: number[]
  wochenstunden: number
  wochenstundenLehrer: number
  idKursFortschreibungsart: number
  schulnummer: number | null
  istEpochalunterricht: boolean
  bezeichnungZeugnis: string
}

export async function createKurs(payload: KursCreatePayload): Promise<UploadResult> {
  try {
    const response = await getApiClient().post('/kurse/create', payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface DbKursEintrag {
  id: number
  kuerzel: string
  idFach: number | null
  kursartAllg: string
  idJahrgaenge: number[]
  idLehrer: number | null
  wochenstunden?: number
  schueler?: Array<{ id: number }>
}

export interface LeistungsdatenEintrag {
  id: number
  fachID: number
  kursID?: number | null
}

export async function fetchLeistungsdatenFuerLernabschnitt(
  lernabschnittId: number,
): Promise<LeistungsdatenEintrag[]> {
  try {
    const response = await getApiClient().get(
      `/schueler/lernabschnittsdaten/${lernabschnittId}`,
      { params: { _t: Date.now() } },
    )
    const data = response.data as { leistungsdaten?: LeistungsdatenEintrag[] }
    return Array.isArray(data?.leistungsdaten) ? data.leistungsdaten : []
  } catch {
    return []
  }
}

export async function deleteSchuelerLeistungsdaten(id: number): Promise<UploadResult> {
  try {
    await getApiClient().delete(`/schueler/leistungsdaten/delete/multiple`, { data: [id] })
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function createSchuelerLeistungsdaten(
  lernabschnittID: number,
  fachID: number,
): Promise<UploadResult> {
  try {
    const response = await getApiClient().post('/schueler/leistungsdaten/create', { lernabschnittID, fachID })
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function patchSchuelerLeistungsdaten(
  id: number,
  patch: Record<string, unknown>,
): Promise<UploadResult> {
  try {
    await getApiClient().patch(`/schueler/leistungsdaten/${id}`, patch)
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function fetchKurseFuerAbschnitt(abschnittId: number): Promise<DbKursEintrag[]> {
  const response = await getApiClient().get(`/kurse/abschnitt/${abschnittId}`, {
    params: { _t: Date.now() },
  })
  return Array.isArray(response.data) ? response.data : []
}

export interface SchuelerListeEintrag {
  id: number
  nachname: string
  vorname: string
  geburtsdatum?: string | null
  status?: number
}

/** strict: Fehler weiterwerfen statt leerer Liste (z. B. für die Duplikaterkennung beim Import) */
export async function fetchSchuelerAktuell(strict = false): Promise<SchuelerListeEintrag[]> {
  try {
    const response = await getApiClient().get<SchuelerListeEintrag[]>('/schueler/aktuell')
    return Array.isArray(response.data) ? response.data : []
  } catch (error: unknown) {
    if (strict) throw new Error(toAppError(error).messageUser)
    return []
  }
}

export async function fetchSchuelerSchulbesuch(id: number): Promise<Record<string, unknown> | null> {
  try {
    const response = await getApiClient().get<Record<string, unknown>>(`/schueler/${id}/schulbesuch`)
    return response.data ?? null
  } catch {
    return null
  }
}

export async function patchSchuelerSchulbesuch(
  id: number,
  patch: Record<string, unknown>,
): Promise<UploadResult> {
  try {
    await getApiClient().patch(`/schueler/${id}/schulbesuch`, patch)
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface SchulEintrag {
  id: number
  kuerzel?: string | null
  kurzbezeichnung?: string | null
  schulnummerStatistik?: string | null
  name: string
  idSchulform?: number | null
  strassenname?: string | null
  hausnummer?: string | null
  zusatzHausnummer?: string | null
  plz?: string | null
  ort?: string | null
  telefon?: string | null
  fax?: string | null
  email?: string | null
  schulleiter?: string | null
  sortierung: number
  istSichtbar: boolean
}

/** Eintrag aus dem allgemeinen NRW-Schulverzeichnis (GET /schule/allgemein/schulen) */
export interface SchulenKatalogEintrag {
  SchulNr: string
  ABez1?: string
  ABez2?: string
  ABez3?: string
  KurzBez?: string
  SF?: string
  Strasse?: string
  PLZ?: string
  Ort?: string
  TelVorw?: string
  Telefon?: string
  FaxVorw?: string
  Fax?: string
  Email?: string
}

export interface KatalogEntlassgrund {
  id: number
  bezeichnung: string
  sortierung?: number
  istSichtbar?: boolean
}

export async function fetchEntlassgruende(): Promise<Set<number>> {
  try {
    const response = await getApiClient().get<KatalogEntlassgrund[]>('/entlassgruende')
    const set = new Set<number>()
    for (const e of response.data) if (e.id) set.add(e.id)
    return set
  } catch {
    return new Set()
  }
}

export async function fetchSchulKatalog(): Promise<SchulEintrag[]> {
  try {
    const response = await getApiClient().get<SchulEintrag[]>('/schule/schulen')
    return Array.isArray(response.data) ? response.data : []
  } catch {
    return []
  }
}

export async function fetchAllgemeineSchulen(): Promise<SchulenKatalogEintrag[]> {
  try {
    const response = await getApiClient().get<SchulenKatalogEintrag[]>('/schule/allgemein/schulen')
    return Array.isArray(response.data) ? response.data : []
  } catch {
    return []
  }
}

function splitStrasse(strasse: string): { name: string; nr: string; zusatz: string } {
  const match = strasse.trim().match(/^(.*?)\s+(\d+\w*)(\s+\S+)?$/)
  if (!match) return { name: strasse.trim(), nr: '', zusatz: '' }
  return { name: match[1].trim(), nr: match[2].trim(), zusatz: match[3]?.trim() ?? '' }
}

export function schulenKatalogToSchulEintrag(
  sk: SchulenKatalogEintrag,
  schulformenMap: Map<string, number>,
): Omit<SchulEintrag, 'id'> {
  const idSchulform = sk.SF ? (schulformenMap.get(sk.SF.trim()) ?? null) : null
  const strasse = splitStrasse(sk.Strasse ?? '')
  const name = [sk.ABez1, sk.ABez2, sk.ABez3].filter(Boolean).join(' ') || `Schule ${sk.SchulNr}`
  return {
    schulnummerStatistik: sk.SchulNr,
    kuerzel: null,
    kurzbezeichnung: sk.KurzBez ?? null,
    name,
    idSchulform,
    strassenname: strasse.name || null,
    hausnummer: strasse.nr || null,
    zusatzHausnummer: strasse.zusatz || null,
    plz: sk.PLZ ?? null,
    ort: sk.Ort ?? null,
    telefon: sk.Telefon ?? null,
    fax: sk.Fax ?? null,
    email: sk.Email ?? null,
    schulleiter: null,
    sortierung: 32000,
    istSichtbar: true,
  }
}

export interface KindergartenEintrag {
  id: number
  bezeichnung: string
}

export async function fetchKindergaerten(): Promise<KindergartenEintrag[]> {
  try {
    const resp = await getApiClient().get<KindergartenEintrag[]>('/kindergaerten')
    return resp.data
  } catch {
    return []
  }
}

export async function createKindergarten(bezeichnung: string): Promise<{ id: number } | { error: string }> {
  try {
    const resp = await getApiClient().post<KindergartenEintrag>('/kindergarten/create', {
      bezeichnung,
      bemerkung: null,
      tel: null,
      email: null,
      strassenname: null,
      hausNr: null,
      hausNrZusatz: null,
      plz: null,
      ort: null,
      sortierung: 32000,
      istSichtbar: true,
    })
    return { id: resp.data.id }
  } catch (error: unknown) {
    return { error: toAppError(error).messageUser }
  }
}

export async function createSchuleInKatalog(
  schulnummer: string,
  vollDaten?: Omit<SchulEintrag, 'id'>,
): Promise<{ id: number } | { error: string }> {
  try {
    const body = vollDaten ?? {
      name: `Schule ${schulnummer}`,
      schulnummerStatistik: schulnummer,
      sortierung: 32000,
      istSichtbar: true,
    }
    const response = await getApiClient().post<SchulEintrag | number>('/schule/schulen/create', body)
    const id = typeof response.data === 'number'
      ? response.data
      : (response.data as SchulEintrag).id
    if (!id) throw new Error(`Schule angelegt, aber keine gültige ID in der Antwort: ${JSON.stringify(response.data)}`)
    return { id }
  } catch (error: unknown) {
    return { error: toAppError(error).messageUser }
  }
}

export interface LernplattformEintrag {
  id: number
  bezeichnung: string
  [key: string]: unknown
}

export async function fetchLernplattformen(schema: string): Promise<LernplattformEintrag[]> {
  const response = await getRootClient().get(`/api/external/${schema}/v1/lernplattformen`)
  return Array.isArray(response.data) ? response.data : []
}

export async function downloadLernplattformExport(
  schema: string,
  idLernplattform: number,
  idSchuljahresabschnitt: number,
  format: 'json' | 'gzip',
  bezeichnung: string,
  abschnittLabel: string,
): Promise<{ blob: Blob; filename: string }> {
  const path = format === 'gzip'
    ? `/api/external/${schema}/v1/lernplattformen/${idLernplattform}/${idSchuljahresabschnitt}/gzip`
    : `/api/external/${schema}/v1/lernplattformen/${idLernplattform}/${idSchuljahresabschnitt}`
  const response = await getRootClient().get(path, { responseType: 'blob' })
  const date = new Date().toISOString().slice(0, 10)
  const ext = format === 'gzip' ? 'json.gz' : 'json'
  const safeName      = bezeichnung.replace(/[^a-zA-Z0-9\-äöüÄÖÜß]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '')
  const safeAbschnitt = abschnittLabel.replace(/[^a-zA-Z0-9\-äöüÄÖÜß]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '')
  const filename = `lernplattform_${safeName}_${safeAbschnitt}_${date}.${ext}`
  return { blob: response.data as Blob, filename }
}


// ── Lernabschnittsdaten ──────────────────────────────────────────────────────

export interface LernabschnittVorhanden {
  id: number
  wechselNr: number
}

/** Lernabschnitte eines Schülers in einem Schuljahresabschnitt (meist einer, bei Klassenwechsel mehrere) */
export async function fetchLernabschnittsdaten(idSchueler: number, idSchuljahresabschnitt: number): Promise<LernabschnittVorhanden[]> {
  try {
    const resp = await getApiClient().get<LernabschnittVorhanden[]>(`/schueler/lernabschnittsdaten/${idSchueler}/${idSchuljahresabschnitt}`)
    return Array.isArray(resp.data) ? resp.data : []
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return []
    throw new Error(toAppError(error).messageUser)
  }
}

export async function patchLernabschnittsdaten(id: number, patch: Record<string, unknown>): Promise<UploadResult> {
  try {
    await getApiClient().patch(`/schueler/lernabschnittsdaten/${id}`, patch)
    return { success: true, id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/**
 * Legt den Lernabschnitt eines Schülers in einem Schuljahresabschnitt an. Der Server vergibt immer die WechselNr 0
 * und ignoriert unbekannte Attribute stillschweigend; weitere Abschnitte nach einem Wechsel sind so nicht anlegbar.
 */
export async function createLernabschnittsdaten(
  idSchueler: number,
  idSchuljahresabschnitt: number,
  daten: Record<string, unknown>,
): Promise<UploadResult> {
  try {
    const resp = await getApiClient().post('/schueler/lernabschnittsdaten', {
      ...daten,
      schuelerID: idSchueler,
      schuljahresabschnitt: idSchuljahresabschnitt,
    })
    return { success: true, id: resp.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface FoerderschwerpunktEintrag {
  id: number
  /** Schulinternes Kürzel (Feldname der API: bezeichnung) */
  bezeichnung: string
  kuerzelStatistik?: string | null
}

// ── Einwilligungen und Lernplattformen ───────────────────────────────────────

/** IDs der Personentypen im Katalog der Einwilligungsarten */
export const PERSONTYP_LEHRER = 1
export const PERSONTYP_SCHUELER = 2

export interface EinwilligungsartEintrag {
  id: number
  bezeichnung: string
  schluessel?: string | null
  idPersonTyp: number
}

export async function fetchEinwilligungsarten(idPersonTyp: number): Promise<EinwilligungsartEintrag[]> {
  const response = await getApiClient().get<EinwilligungsartEintrag[]>('/schule/einwilligungsarten')
  return (Array.isArray(response.data) ? response.data : []).filter(a => a.idPersonTyp === idPersonTyp)
}

/** Lernplattform-Katalog der Schule (nicht zu verwechseln mit fetchLernplattformen der externen Export-API) */
export async function fetchLernplattformKatalog(): Promise<LernplattformEintrag[]> {
  const response = await getApiClient().get<LernplattformEintrag[]>('/schule/lernplattformen')
  return Array.isArray(response.data) ? response.data : []
}

/**
 * Die Einträge je Person legt der Server selbst an, per API werden sie nur geändert.
 * Fehlt der Eintrag, antwortet der Server mit 404.
 */
async function patchZustimmung(pfad: string, patch: Record<string, boolean>, person: string): Promise<UploadResult> {
  try {
    await getApiClient().patch(pfad, patch)
    return { success: true }
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) {
      return { success: false, error: `${person} ist dafür kein Eintrag vorhanden` }
    }
    return { success: false, error: toAppError(error).messageUser }
  }
}

export function patchSchuelerEinwilligung(idSchueler: number, idEinwilligungsart: number, zustimmung: Zustimmung): Promise<UploadResult> {
  const patch: Record<string, boolean> = {}
  if (zustimmung.abgefragt !== undefined) patch.abgefragt = zustimmung.abgefragt
  if (zustimmung.zugestimmt !== undefined) patch.status = zustimmung.zugestimmt
  return patchZustimmung(`/schueler/${idSchueler}/einwilligungen/${idEinwilligungsart}`, patch, 'Beim Schüler')
}

/** „Zugestimmt“ entspricht der Einwilligung zur Nutzung; Audio-/Videokonferenz bleiben unverändert */
export function patchSchuelerLernplattform(idSchueler: number, idLernplattform: number, zustimmung: Zustimmung): Promise<UploadResult> {
  const patch: Record<string, boolean> = {}
  if (zustimmung.abgefragt !== undefined) patch.einwilligungAbgefragt = zustimmung.abgefragt
  if (zustimmung.zugestimmt !== undefined) patch.einwilligungNutzung = zustimmung.zugestimmt
  return patchZustimmung(`/schueler/${idSchueler}/lernplattformen/${idLernplattform}`, patch, 'Beim Schüler')
}

/** Anders als bei Schülern heißen die Attribute istAbgefragt und istZugestimmt */
export function patchLehrerEinwilligung(idLehrer: number, idEinwilligungsart: number, zustimmung: Zustimmung): Promise<UploadResult> {
  const patch: Record<string, boolean> = {}
  if (zustimmung.abgefragt !== undefined) patch.istAbgefragt = zustimmung.abgefragt
  if (zustimmung.zugestimmt !== undefined) patch.istZugestimmt = zustimmung.zugestimmt
  return patchZustimmung(`/lehrer/${idLehrer}/einwilligungen/${idEinwilligungsart}`, patch, 'Bei der Lehrkraft')
}

export function patchLehrerLernplattform(idLehrer: number, idLernplattform: number, zustimmung: Zustimmung): Promise<UploadResult> {
  const patch: Record<string, boolean> = {}
  if (zustimmung.abgefragt !== undefined) patch.einwilligungAbgefragt = zustimmung.abgefragt
  if (zustimmung.zugestimmt !== undefined) patch.einwilligungNutzung = zustimmung.zugestimmt
  return patchZustimmung(`/lehrer/${idLehrer}/lernplattformen/${idLernplattform}`, patch, 'Bei der Lehrkraft')
}

// ── Abschnittsbezogene Lehrerdaten ───────────────────────────────────────────

export async function fetchSchulinterneFunktionen(): Promise<{ id: number; bezeichnung: string }[]> {
  const response = await getApiClient().get('/schule/schulinterne-funktionen')
  return Array.isArray(response.data) ? response.data : []
}

/** Gegen diese Nummern prüft der Server die Stammschulnummer einer Lehrkraft */
export async function fetchStatistikSchulnummern(): Promise<Set<string>> {
  const response = await getApiClient().get<SchulEintrag[]>('/schule/schulen')
  return new Set((Array.isArray(response.data) ? response.data : []).flatMap(s => s.schulnummerStatistik ? [s.schulnummerStatistik] : []))
}

/** Der Server verhindert keinen zweiten Datensatz je Lehrkraft und Abschnitt, daher wird immer vorher gelesen */
async function findeAbschnittsdaten(idLehrer: number, idSchuljahresabschnitt: number): Promise<LehrerAbschnittsdaten | undefined> {
  const response = await getApiClient().get<{ abschnittsdaten?: LehrerAbschnittsdaten[] }>(`/lehrer/${idLehrer}/personaldaten`)
  const liste = response.data.abschnittsdaten
  // Ohne Liste ließe sich nicht erkennen, ob der Datensatz schon existiert
  if (!Array.isArray(liste)) throw new Error('Der Server liefert keine Abschnittsdaten der Lehrkraft')
  return liste.find(a => a.idSchuljahresabschnitt === idSchuljahresabschnitt)
}

async function legeAbschnittsdatenAn(idLehrer: number, idSchuljahresabschnitt: number, daten: Record<string, string | number>): Promise<number> {
  const response = await getApiClient().post<{ id: number }>('/lehrer/personalabschnittsdaten', { ...daten, idLehrer, idSchuljahresabschnitt })
  return response.data.id
}

export async function sendeAbschnittsdaten(
  idLehrer: number,
  idSchuljahresabschnitt: number,
  daten: Record<string, string | number>,
): Promise<UploadResult> {
  try {
    const vorhanden = await findeAbschnittsdaten(idLehrer, idSchuljahresabschnitt)
    if (vorhanden) {
      await getApiClient().patch(`/lehrer/personalabschnittsdaten/${vorhanden.id}`, daten)
      return { success: true, aktion: 'ueberschrieben' }
    }
    await legeAbschnittsdatenAn(idLehrer, idSchuljahresabschnitt, daten)
    return { success: true, aktion: 'angelegt' }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/**
 * Anrechnung, Mehr-, Minderleistung oder Funktion. Gibt es zum Grund schon einen Eintrag, wird dessen Anzahl
 * überschrieben, eine vorhandene Funktion bleibt unverändert. Fehlende Abschnittsdaten werden angelegt.
 */
export async function sendeLehrerEintrag(
  idLehrer: number,
  idSchuljahresabschnitt: number,
  art: EintragArt,
  idGrund: number,
  anzahl: number | null,
): Promise<UploadResult> {
  let abschnittAngelegt = false
  try {
    const vorhanden = await findeAbschnittsdaten(idLehrer, idSchuljahresabschnitt)
    if (art === 'funktion') {
      if (vorhanden?.funktionen.some(f => f.idFunktion === idGrund)) return { success: true, aktion: 'uebersprungen' }
    } else {
      const liste = vorhanden?.[art === 'anrechnung' ? 'anrechnungen' : art] ?? []
      const treffer = liste.filter(e => e.idGrund === idGrund)
      if (treffer.length > 1) return { success: false, error: `Zu diesem Grund gibt es bereits ${treffer.length} Einträge – bitte im SVWS-Client bereinigen` }
      if (treffer.length === 1) {
        // Anrechnung: Der Server nimmt die ID nur aus dem Anfragekörper. Minderleistung: Dort ist sie kein Attribut.
        const patch = art === 'minderleistung' ? { anzahl } : { id: treffer[0].id, anzahl }
        await getApiClient().patch(`/lehrer/personalabschnittsdaten/${art}/${treffer[0].id}`, patch)
        return { success: true, aktion: 'ueberschrieben' }
      }
    }

    let idAbschnittsdaten = vorhanden?.id
    if (idAbschnittsdaten === undefined) {
      idAbschnittsdaten = await legeAbschnittsdatenAn(idLehrer, idSchuljahresabschnitt, {})
      abschnittAngelegt = true
    }
    if (art === 'funktion') {
      await getApiClient().post('/lehrer/funktionen', { idAbschnittsdaten, idFunktion: idGrund })
    } else {
      await getApiClient().post(`/lehrer/personalabschnittsdaten/${art}/add`, { idAbschnittsdaten, idGrund, anzahl })
    }
    return { success: true, aktion: 'angelegt' }
  } catch (error: unknown) {
    const meldung = toAppError(error).messageUser
    return { success: false, error: abschnittAngelegt ? `Abschnittsdaten angelegt, Eintrag nicht gespeichert: ${meldung}` : meldung }
  }
}

// ── Lehrämter und Unterrichtsfächer ──────────────────────────────────────────

const LEHRAMT_PFAD = '/lehrer/personaldaten/lehramt'

/**
 * Lehramt, Lehrbefähigung oder Fachrichtung. Der Server verhindert keine doppelten Einträge, daher wird
 * vorher gelesen. Vorhandene Einträge ändern sich nur beim Anerkennungsgrund; ein fehlendes Lehramt
 * einer Befähigung oder Fachrichtung wird angelegt.
 */
export async function sendeLehramtAuftrag(idLehrer: number, auftrag: LehramtAuftrag): Promise<UploadResult> {
  const { art, lehramt, eintrag, idAnerkennungsgrund } = auftrag
  const enthaelt = (k: KatalogSchluessel, id: number) => k.alleIds.includes(id)
  let lehramtAngelegt = false

  /** Vorhandenen Eintrag nur ändern, wenn die Datei einen anderen Anerkennungsgrund nennt */
  const aktualisiere = async (pfad: string, bisher: number | null): Promise<UploadResult> => {
    if (idAnerkennungsgrund === undefined || idAnerkennungsgrund === bisher) return { success: true, aktion: 'uebersprungen' }
    await getApiClient().patch(pfad, { idAnerkennungsgrund })
    return { success: true, aktion: 'ueberschrieben' }
  }

  try {
    const response = await getApiClient().get<{ lehraemter?: LehrerLehramtEintrag[] }>(`/lehrer/${idLehrer}/personaldaten`)
    if (!Array.isArray(response.data.lehraemter)) throw new Error('Der Server liefert keine Lehrämter der Lehrkraft')
    const treffer = response.data.lehraemter.filter(l => enthaelt(lehramt, l.idKatalogLehramt))
    if (treffer.length > 1) return { success: false, error: 'Das Lehramt ist bei der Lehrkraft mehrfach vorhanden – bitte im SVWS-Client bereinigen' }
    const vorhanden = treffer[0]

    if (art === 'lehramt') {
      if (vorhanden) return await aktualisiere(`${LEHRAMT_PFAD}/${vorhanden.id}`, vorhanden.idAnerkennungsgrund)
      await getApiClient().post(LEHRAMT_PFAD, { idLehrer, idKatalogLehramt: lehramt.id, idAnerkennungsgrund })
      return { success: true, aktion: 'angelegt' }
    }
    if (!eintrag) return { success: false, error: 'Eintrag nicht zugeordnet' }

    const pfad = `${LEHRAMT_PFAD}/${art === 'lehrbefaehigung' ? 'lehrbefaehigung' : 'fachrichtungen'}`
    const liste = art === 'lehrbefaehigung'
      ? (vorhanden?.lehrbefaehigungen ?? []).map(e => ({ ...e, idKatalog: e.idLehrbefaehigung }))
      : (vorhanden?.fachrichtungen ?? []).map(e => ({ ...e, idKatalog: e.idFachrichtung }))
    const gleiche = liste.filter(e => enthaelt(eintrag, e.idKatalog))
    if (gleiche.length > 1) return { success: false, error: 'Der Eintrag ist beim Lehramt mehrfach vorhanden – bitte im SVWS-Client bereinigen' }
    if (gleiche.length === 1) return await aktualisiere(`${pfad}/${gleiche[0].id}`, gleiche[0].idAnerkennungsgrund)

    let idLehramt = vorhanden?.id
    if (idLehramt === undefined) {
      const neu = await getApiClient().post<{ id: number }>(LEHRAMT_PFAD, { idLehrer, idKatalogLehramt: lehramt.id })
      idLehramt = neu.data.id
      lehramtAngelegt = true
    }
    await getApiClient().post(pfad, {
      idLehramt,
      [art === 'lehrbefaehigung' ? 'idLehrbefaehigung' : 'idFachrichtung']: eintrag.id,
      idAnerkennungsgrund,
    })
    return { success: true, aktion: 'angelegt' }
  } catch (error: unknown) {
    const meldung = toAppError(error).messageUser
    return { success: false, error: lehramtAngelegt ? `Lehramt angelegt, Eintrag nicht gespeichert: ${meldung}` : meldung }
  }
}

/** Wie im SVWS-Client gibt es je Lehrkraft und Fach nur einen Eintrag; der Server selbst prüft das nicht */
export async function sendeUnterrichtsfach(
  idLehrer: number,
  idFach: number,
  daten: Record<string, string | boolean>,
): Promise<UploadResult> {
  try {
    const response = await getApiClient().get<{ id: number; idFach: number }[]>(`/lehrer/${idLehrer}/personaldaten/unterrichtsfach`)
    if (!Array.isArray(response.data)) throw new Error('Der Server liefert keine Unterrichtsfächer der Lehrkraft')
    const treffer = response.data.filter(f => f.idFach === idFach)
    if (treffer.length > 1) return { success: false, error: 'Das Fach ist bei der Lehrkraft mehrfach vorhanden – bitte im SVWS-Client bereinigen' }
    if (treffer.length === 1) {
      if (Object.keys(daten).length === 0) return { success: true, aktion: 'uebersprungen' }
      await getApiClient().patch(`/lehrer/personaldaten/unterrichtsfach/${treffer[0].id}`, daten)
      return { success: true, aktion: 'ueberschrieben' }
    }
    // Beide Stufen sind beim Anlegen Pflicht
    await getApiClient().post('/lehrer/personaldaten/unterrichtsfach', { istSek1: false, istSek2: false, ...daten, idLehrer, idFach })
    return { success: true, aktion: 'angelegt' }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export async function patchLehrerPersonaldaten(idLehrer: number, patch: Record<string, string>): Promise<UploadResult> {
  try {
    await getApiClient().patch(`/lehrer/${idLehrer}/personaldaten`, patch)
    return { success: true, id: idLehrer }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

// ── Vermerke ─────────────────────────────────────────────────────────────────

export interface VermerkartEintrag {
  id: number
  bezeichnung: string
}

export async function fetchVermerkarten(): Promise<VermerkartEintrag[]> {
  const response = await getApiClient().get<VermerkartEintrag[]>('/schule/vermerkarten')
  return Array.isArray(response.data) ? response.data : []
}

/** Nur nach ausdrücklicher Bestätigung aufrufen: Eine Vermerkart legt fest, welche Daten gespeichert werden */
export async function createVermerkart(bezeichnung: string): Promise<{ id: number } | { error: string }> {
  try {
    const resp = await getApiClient().post<VermerkartEintrag>('/schule/vermerkarten/new', {
      bezeichnung,
      sortierung: 32000,
      istSichtbar: true,
    })
    return { id: resp.data.id }
  } catch (error: unknown) {
    return { error: toAppError(error).messageUser }
  }
}

export interface VermerkVorhanden {
  id: number
  idVermerkart?: number | null
  bemerkung?: string | null
}

/** Vorhandene Vermerke eines Schülers; 404 bedeutet „keine Vermerke“ */
export async function fetchSchuelerVermerke(idSchueler: number): Promise<VermerkVorhanden[]> {
  try {
    const response = await getApiClient().get<VermerkVorhanden[]>(`/schueler/${idSchueler}/vermerke`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return []
    throw new Error(toAppError(error).messageUser)
  }
}

/**
 * Datum und „angelegt von“ setzt der Server selbst (heute, angemeldeter Benutzer). Er lehnt die
 * Anfrage ab, wenn diese Attribute mitgeschickt werden.
 */
export async function createSchuelerVermerk(idSchueler: number, idVermerkart: number, bemerkung: string): Promise<UploadResult> {
  try {
    const resp = await getApiClient().post('/schueler/vermerke', { idSchueler, idVermerkart, bemerkung })
    return { success: true, id: resp.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

// ── Sprachen ─────────────────────────────────────────────────────────────────

/** Liste zu einem Schüler; 404 bedeutet „keine Einträge“ */
async function fetchEintragsListe<T>(pfad: string): Promise<T[]> {
  try {
    const response = await getApiClient().get<T[]>(pfad)
    return Array.isArray(response.data) ? response.data : []
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return []
    throw new Error(toAppError(error).messageUser)
  }
}

async function sendeEintrag(methode: 'post' | 'patch', pfad: string, daten: ImportDaten): Promise<UploadResult> {
  try {
    const resp = await getApiClient()[methode](pfad, daten)
    return { success: true, id: resp.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

export interface SprachbelegungVorhanden {
  sprache: string
}

export const fetchSprachbelegungen = (idSchueler: number) =>
  fetchEintragsListe<SprachbelegungVorhanden>(`/schueler/${idSchueler}/sprachen/belegungen`)

export const createSprachbelegung = (idSchueler: number, daten: ImportDaten) =>
  sendeEintrag('post', `/schueler/${idSchueler}/sprachen/belegungen`, daten)

/** Eine Belegung wird über das Sprachkürzel angesprochen; es muss auch im Patch stehen */
export const patchSprachbelegung = (idSchueler: number, sprache: string, daten: ImportDaten) =>
  sendeEintrag('patch', `/schueler/${idSchueler}/sprache/${encodeURIComponent(sprache)}/belegung`, daten)

export interface SprachpruefungVorhanden {
  id: number
  sprache: string
  jahrgang?: string | null
  istHSUPruefung?: boolean
}

export const fetchSprachpruefungen = (idSchueler: number) =>
  fetchEintragsListe<SprachpruefungVorhanden>(`/schueler/${idSchueler}/sprachen/pruefungen`)

export const createSprachpruefung = (idSchueler: number, daten: ImportDaten) =>
  sendeEintrag('post', `/schueler/${idSchueler}/sprachen/pruefungen`, daten)

export const patchSprachpruefung = (idSchueler: number, idPruefung: number, daten: ImportDaten) =>
  sendeEintrag('patch', `/schueler/${idSchueler}/sprache/${idPruefung}/pruefung`, daten)

// ── KAoA ─────────────────────────────────────────────────────────────────────

export interface LernabschnittListeEintrag {
  schuljahresabschnitt: number
  wechselNr: number
  /** ASD-Kürzel des Jahrgangs */
  jahrgang?: string | null
}

export const fetchSchuelerLernabschnittsliste = (idSchueler: number) =>
  fetchEintragsListe<LernabschnittListeEintrag>(`/schueler/${idSchueler}/lernabschnitte`)

export interface KAoAVorhanden {
  id: number
  idSchuljahresabschnitt: number
  idZusatzmerkmal: number
}

export const fetchSchuelerKAoA = (idSchueler: number) =>
  fetchEintragsListe<KAoAVorhanden>(`/schueler/${idSchueler}/kaoa`)

export const createSchuelerKAoA = (idSchueler: number, daten: ImportDaten) =>
  sendeEintrag('post', `/schueler/${idSchueler}/kaoa/create`, daten)

export const patchSchuelerKAoA = (idSchueler: number, idEintrag: number, daten: ImportDaten) =>
  sendeEintrag('patch', `/schueler/${idSchueler}/kaoa/${idEintrag}`, daten)

// ── Abiturdaten für die Statistik ───────────────────────────────────────────

/**
 * Der Endpunkt /schueler/{id}/abiturstatistik ist erst als Entwurf mit dem SVWS-Team abzustimmen
 * (docs/svws-server/endpunkt-abiturstatistik.md). Bis er im Server vorhanden ist, prüft die Kachel
 * „Abiturdaten“ nur und sendet nicht.
 */
export const ABITURSTATISTIK_ENDPUNKT_VORHANDEN = false

/** Body von GET/PUT /schueler/{id}/abiturstatistik (Entwurf) */
export interface SchuelerAbiturStatistikdaten {
  idSchueler: number
  /** Abschnitt des letzten Lernabschnitts (Q2.2 bzw. letztes Semester) */
  idSchuljahresabschnitt: number
  faecher: { abiturFach: number; idFach: number }[]
  note: string | null
  istZugelassen: boolean
  hatBestanden: boolean
  istZurueckgetreten: boolean
}

/** null = für den Schüler liegen keine Abiturdaten vor */
export async function fetchSchuelerAbiturStatistik(idSchueler: number): Promise<SchuelerAbiturStatistikdaten | null> {
  try {
    const response = await getApiClient().get<SchuelerAbiturStatistikdaten>(`/schueler/${idSchueler}/abiturstatistik`)
    return response.data ?? null
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return null
    throw new Error(toAppError(error).messageUser)
  }
}

/**
 * Legt die Abiturdaten an oder ersetzt sie. daten enthält idFach1 … idFach5 (lückenlos ab 1),
 * idSchuljahresabschnitt, die Note nur, wenn angegeben, sowie die drei Statusangaben.
 */
export async function putSchuelerAbiturStatistik(idSchueler: number, daten: ImportDaten): Promise<UploadResult> {
  const faecher: SchuelerAbiturStatistikdaten['faecher'] = []
  for (let nr = 1; typeof daten[`idFach${nr}`] === 'number'; nr++) {
    faecher.push({ abiturFach: nr, idFach: daten[`idFach${nr}`] as number })
  }
  const payload: SchuelerAbiturStatistikdaten = {
    idSchueler,
    idSchuljahresabschnitt: daten.idSchuljahresabschnitt as number,
    faecher,
    note: typeof daten.note === 'string' ? daten.note : null,
    istZugelassen: daten.istZugelassen === true,
    hatBestanden: daten.hatBestanden === true,
    istZurueckgetreten: daten.istZurueckgetreten === true,
  }
  try {
    await getApiClient().put(`/schueler/${idSchueler}/abiturstatistik`, payload)
    return { success: true, id: idSchueler }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

// ── Telefone ─────────────────────────────────────────────────────────────────

export interface TelefonartEintrag {
  id: number
  bezeichnung: string
}

export async function fetchTelefonarten(): Promise<TelefonartEintrag[]> {
  const response = await getApiClient().get<TelefonartEintrag[]>('/schule/telefonarten')
  return Array.isArray(response.data) ? response.data : []
}

export async function createTelefonart(bezeichnung: string): Promise<{ id: number } | { error: string }> {
  try {
    const resp = await getApiClient().post<TelefonartEintrag>('/schule/telefonarten/create', {
      bezeichnung,
      sortierung: 32000,
      istSichtbar: true,
    })
    return { id: resp.data.id }
  } catch (error: unknown) {
    return { error: toAppError(error).messageUser }
  }
}

export interface TelefonVorhanden {
  id: number
  idTelefonArt: number
  telefonnummer?: string | null
}

export const fetchSchuelerTelefone = (idSchueler: number) =>
  fetchEintragsListe<TelefonVorhanden>(`/schueler/${idSchueler}/telefone`)

export const createSchuelerTelefon = (idSchueler: number, daten: ImportDaten) =>
  sendeEintrag('post', `/schueler/${idSchueler}/telefon`, daten)

export const patchSchuelerTelefon = (idEintrag: number, daten: ImportDaten) =>
  sendeEintrag('patch', `/schueler/telefon/${idEintrag}`, daten)

// ── Betriebe beim Schüler ────────────────────────────────────────────────────

export interface BeschaeftigungsartEintrag {
  id: number
  bezeichnung: string | null
}

export async function fetchBeschaeftigungsarten(): Promise<BeschaeftigungsartEintrag[]> {
  const response = await getApiClient().get<BeschaeftigungsartEintrag[]>('/beschaeftigungsarten')
  return Array.isArray(response.data) ? response.data : []
}

export interface SchuelerBetriebVorhanden {
  id: number
  idBetrieb: number
  vertragsbeginn?: string | null
}

export const fetchSchuelerBetriebe = (idSchueler: number) =>
  fetchEintragsListe<SchuelerBetriebVorhanden>(`/schueler/schueler-betriebe/${idSchueler}`)

export const createSchuelerBetrieb = (idSchueler: number, daten: ImportDaten) =>
  sendeEintrag('post', '/schueler/schueler-betriebe/create', { ...daten, idSchueler })

export const patchSchuelerBetrieb = (idEintrag: number, daten: ImportDaten) =>
  sendeEintrag('patch', `/schueler/schueler-betriebe/${idEintrag}`, daten)

// ── Erzieher ─────────────────────────────────────────────────────────────────

export interface ErzieherartEintrag {
  id: number
  bezeichnung: string
}

export async function fetchErzieherarten(): Promise<ErzieherartEintrag[]> {
  const response = await getApiClient().get<ErzieherartEintrag[]>('/schule/erzieherarten')
  return Array.isArray(response.data) ? response.data : []
}

export async function createErzieherart(bezeichnung: string): Promise<{ id: number } | { error: string }> {
  try {
    const resp = await getApiClient().post<ErzieherartEintrag>('/schule/erzieherart/new', {
      bezeichnung,
      sortierung: 32000,
      istSichtbar: true,
    })
    return { id: resp.data.id }
  } catch (error: unknown) {
    return { error: toAppError(error).messageUser }
  }
}

export interface ErzieherVorhanden {
  id: number
  nachname?: string | null
  vorname?: string | null
}

/** Vorhandene Erzieher eines Schülers; 404 bedeutet „keine Erzieher“ */
export async function fetchSchuelerErzieher(idSchueler: number): Promise<ErzieherVorhanden[]> {
  try {
    const response = await getApiClient().get<ErzieherVorhanden[]>(`/schueler/${idSchueler}/erzieher`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return []
    throw error
  }
}

export async function fetchErzieherartenById(): Promise<Map<number, string>> {
  const map = new Map<number, string>()
  for (const a of await fetchErzieherarten()) {
    if (a.id && a.bezeichnung) map.set(a.id, a.bezeichnung)
  }
  return map
}

export async function fetchOrtsteileById(): Promise<Map<number, string>> {
  const map = new Map<number, string>()
  for (const ot of await fetchOrtsteile()) {
    if (ot.id && ot.ortsteil) map.set(ot.id, ot.ortsteil)
  }
  return map
}

/** Lädt die Erzieher (Personen mit vollständigen Stammdaten) zu jedem Schüler; Reihenfolge wie `students` */
export async function fetchErzieherFuerSchueler(
  students: SchuelerAuswahl[],
  onProgress: (done: number, total: number) => void,
  concurrency = 15,
): Promise<ErzieherStammdaten[][]> {
  const results: ErzieherStammdaten[][] = new Array(students.length)
  let cursor = 0
  let done = 0

  async function work(): Promise<void> {
    while (cursor < students.length) {
      const i = cursor++
      results[i] = await fetchSchuelerErzieher(students[i].id) as ErzieherStammdaten[]
      onProgress(++done, students.length)
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, students.length) }, work))
  return results
}

/** Legt einen neuen Erzieher-Eintrag mit der 1. Person an */
export async function createErzieher(idSchueler: number, payload: ErzieherStammdatenPayload): Promise<UploadResult> {
  try {
    const resp = await getApiClient().post(`/schueler/erzieher/new/${idSchueler}/1`, payload)
    return { success: true, id: resp.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/** Ergänzt die 2. Person im Erzieher-Eintrag (id = ID aus createErzieher) */
export async function patchErzieherZweitePerson(idErzieher: number, payload: ErzieherStammdatenPayload): Promise<UploadResult> {
  try {
    await getApiClient().patch(`/erzieher/${idErzieher}/stammdaten/2`, payload)
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/** Überschreibt die Stammdaten eines vorhandenen Erziehers (id aus GET /schueler/{id}/erzieher) */
export async function patchErzieher(idErzieher: number, payload: Partial<ErzieherStammdatenPayload>): Promise<UploadResult> {
  try {
    await getApiClient().patch(`/erzieher/${idErzieher}/stammdaten`, payload)
    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}
