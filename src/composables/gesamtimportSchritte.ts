import {
  parseAnsprechpartnerCsv,
  parseBetriebeCsv,
  parseFaecherCsv,
  parseJahrgaengeCsv,
  parseKatalogCsv,
  parseKlassenCsv,
  parseLehraemterCsv,
  parseLehrerAbschnittsdatenCsv,
  parseLehrerCsv,
  parseLehrerEintraegeCsv,
  parseLehrerPersonaldatenCsv,
  parseOrteDatei,
  parseSchuelerBetriebeCsv,
  parseSchuelerCsv,
  parseSchuelerErzieherCsv,
  parseSchuelerLernabschnittCsv,
  parseSchuelerSchulbesuchCsv,
  parseSchulStammdatenCsv,
  parseTelefonCsv,
  parseTeilleistungsartenCsv,
  parseUnterrichtsfaecherCsv,
} from '@/utils/csvParser'
import {
  createSchuleInKatalog,
  createSchuljahresabschnitt,
  fetchAllgemeineSchulen,
  fetchLehrkraefte,
  fetchStatistikSchulnummern,
  schulenKatalogToSchulEintrag,
} from '@/services/svwsService'
import { fetchAllinoneSchulenKataloge } from '@/services/katalogService'
import {
  importiereKlassenunterricht,
  ladeKlassenunterrichtKataloge,
  parseKlassenunterrichtCsv,
  pruefeKlassenunterricht,
} from '@/services/klassenunterrichtService'
import {
  importiereKurse,
  importiereSchuelerUnterricht,
  ladeKursKataloge,
  ladeSchuelerUnterrichtKataloge,
  parseKurseCsv,
  parseSchuelerUnterrichtCsv,
  pruefeKurse,
  pruefeSchuelerUnterricht,
} from '@/services/kursunterrichtService'
import { KATALOG_DEFINITIONEN, type KatalogArt } from '@/models/WeitereKataloge'
import { SCHUL_FELDER, type SchulFeldGruppe } from '@/models/SchulStammdatenImport'
import { vergleicheAbschnitte, type Schuljahresabschnitt } from '@/models/Schule'
import { useSchuleStore } from '@/stores/schule'
import { useSchuleStammdatenImportStore } from '@/stores/schuleStammdatenImport'
import { useKatalogImportStore } from '@/stores/weitereKataloge'
import { useOrteStore } from '@/stores/orte'
import { useJahrgaengeStore } from '@/stores/jahrgaenge'
import { useFaecherStore } from '@/stores/faecher'
import { useLehrerStore } from '@/stores/lehrer'
import { useLehrerPersonaldatenStore } from '@/stores/lehrerPersonaldaten'
import { useLehrerAbschnittsdatenStore, useLehrerEintraegeStore } from '@/stores/lehrerAbschnitt'
import { useLehraemterStore, useUnterrichtsfaecherStore } from '@/stores/lehrerQualifikation'
import { useKlassenStore } from '@/stores/klassen'
import { useBetriebeStore } from '@/stores/betriebe'
import { useSchuelerStore } from '@/stores/schueler'
import { useLernabschnitteStore } from '@/stores/lernabschnitte'
import { useSchulbesuchStore } from '@/stores/schulbesuch'
import { useErzieherStore } from '@/stores/erzieher'
import { useTelefoneStore } from '@/stores/telefone'
import { useSchuelerBetriebeStore } from '@/stores/schuelerBetriebe'
import { useTeilleistungsartenStore } from '@/stores/teilleistungsarten'

/**
 * Import aller Dateien des Statistik-Imports in einem Lauf. Jeder Schritt nutzt dieselben Stores
 * wie der Import-Bereich der Datei: einlesen, Vorhandenes laden und prüfen, senden. Was danach
 * noch fehlerhaft ist, steht in den Tabellen der jeweiligen Bereiche zur Nacharbeit bereit.
 */

export interface SchrittErgebnis {
  angelegt: number
  geaendert: number
  /** Bereits vorhanden oder übersprungen */
  vorhanden: number
  fehler: number
  /** Häufigste Fehlerursachen, mit Anzahl */
  meldungen: string[]
}

export interface GesamtimportKontext {
  abschnitt: Schuljahresabschnitt
}

type Schritt = (file: File, kontext: GesamtimportKontext) => Promise<SchrittErgebnis>

interface Zeile { _errors: string[]; _valid: boolean; _sent: boolean; _vorhanden?: boolean }

const MAX_MELDUNGEN = 5

/** Fasst die Fehler der nicht gesendeten Zeilen nach Ursache zusammen */
function meldungenAus(rows: readonly Zeile[], ignoriere: (z: Zeile) => boolean = () => false): string[] {
  const jeUrsache = new Map<string, number>()
  for (const r of rows) {
    if (r._sent || r._vorhanden || ignoriere(r)) continue
    for (const m of r._errors) jeUrsache.set(m, (jeUrsache.get(m) ?? 0) + 1)
  }
  return [...jeUrsache].sort((a, b) => b[1] - a[1]).slice(0, MAX_MELDUNGEN).map(([m, n]) => (n > 1 ? `${n}× ${m}` : m))
}

function ergebnis(rows: readonly Zeile[], gesendet: { sent: number; updated?: number; skipped?: number; failed: number }): SchrittErgebnis {
  const ungueltig = rows.filter(r => !r._sent && !r._valid && !r._vorhanden).length
  return {
    angelegt: gesendet.sent,
    geaendert: gesendet.updated ?? 0,
    vorhanden: (gesendet.skipped ?? 0) + rows.filter(r => r._vorhanden && !r._sent).length,
    fehler: Math.max(gesendet.failed, ungueltig),
    meldungen: meldungenAus(rows),
  }
}

const normiere = (s: string | null | undefined): string => (s ?? '').trim().toLowerCase()

/**
 * Zeilen, deren Schlüssel es in der Datenbank schon gibt, gelten als vorhanden und werden nicht gesendet.
 * So lässt sich der Import wiederholen, ohne Einträge doppelt anzulegen.
 */
function markiereVorhandene<T extends Zeile>(rows: T[], vorhanden: Iterable<string>, schluessel: (r: T) => string): T[] {
  const bekannt = new Set([...vorhanden].filter(Boolean))
  return rows.map(r => !r._sent && bekannt.has(schluessel(r))
    ? { ...r, _valid: false, _errors: [], _vorhanden: true }
    : r)
}

function pruefeLeer<T>(rows: T[]): T[] {
  if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
  return rows
}

async function schulFelder(file: File, gruppe: SchulFeldGruppe): Promise<SchrittErgebnis> {
  const store = useSchuleStammdatenImportStore()
  const geladen = await store.ladeAktuell()
  if (geladen.error) throw new Error(geladen.error)
  const { werte, unbekannt } = await parseSchulStammdatenCsv(file, SCHUL_FELDER.filter(f => f.gruppe === gruppe))
  const { nichtAnSchulform } = store.uebernimmWerte(werte)
  const fehlerhaft = store.zeilen(gruppe).filter(z => z.fehler)
  const gesendet = await store.sende(gruppe)
  const meldungen = [
    ...fehlerhaft.map(z => `${z.feld.titel}: ${z.fehler}`),
    ...(gesendet.error ? [gesendet.error] : []),
    ...(unbekannt.length > 0 ? [`Unbekannte Felder übergangen: ${unbekannt.join(', ')}`] : []),
    ...(nichtAnSchulform.length > 0 ? [`An der Schulform nicht vorgesehen: ${nichtAnSchulform.join(', ')}`] : []),
  ]
  return { angelegt: 0, geaendert: gesendet.gesendet, vorhanden: 0, fehler: fehlerhaft.length + (gesendet.error ? 1 : 0), meldungen }
}

function katalog(art: KatalogArt): Schritt {
  return async (file) => {
    const store = useKatalogImportStore(art)
    store.setRows(pruefeLeer(await parseKatalogCsv(file, KATALOG_DEFINITIONEN[art].spalten)))
    const geladen = await store.loadExisting()
    if (geladen.error) throw new Error(geladen.error)
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll()
    return ergebnis(store.rows, gesendet)
  }
}

/** Obergrenze gegen Tippfehler beim Schuljahr: sechs Schuljahre zurück */
const MAX_FRUEHERE_ABSCHNITTE = 12

/**
 * Legt die Abschnitte an, die vor dem ersten vorhandenen liegen und in den Lernabschnitten vorkommen
 * (z. B. die Schuleingangsphase der heutigen 4. Klassen). Der Server legt sie nur lückenlos an.
 */
async function legeFruehereAbschnitteAn(rows: { schuljahr: string; abschnitt: string }[]): Promise<void> {
  const schule = useSchuleStore()
  const genannt = rows
    .map(r => ({ schuljahr: Number(r.schuljahr), abschnitt: Number(r.abschnitt) }))
    .filter(a => a.schuljahr > 0 && (a.abschnitt === 1 || a.abschnitt === 2))
    .sort((a, b) => a.schuljahr - b.schuljahr || a.abschnitt - b.abschnitt)[0]
  if (!genannt) return
  for (let i = 0; i < MAX_FRUEHERE_ABSCHNITTE; i++) {
    const erster = [...schule.abschnitte].sort(vergleicheAbschnitte)[0]
    if (!erster || genannt.schuljahr > erster.schuljahr
      || (genannt.schuljahr === erster.schuljahr && genannt.abschnitt >= erster.abschnitt)) return
    const angelegt = await createSchuljahresabschnitt('vor-erstem')
    if (!angelegt.success) throw new Error(`Früherer Schuljahresabschnitt konnte nicht angelegt werden: ${angelegt.error}`)
    await schule.fetch()
  }
}

/** Schritte je Datei des Ordners (Pfad wie in STATISTIK_DATEIEN) */
export const GESAMTIMPORT_SCHRITTE: Record<string, Schritt> = {
  'schule-stammdaten.csv': (file) => schulFelder(file, 'adresse'),
  'schule-merkmale.csv': (file) => schulFelder(file, 'merkmale'),
  'schule-teilstandorte.csv': katalog('teilstandorte'),

  'orte.csv': async (file) => {
    const store = useOrteStore()
    store.setRows(pruefeLeer((await parseOrteDatei(file)).rows))
    const geladen = await store.loadExisting()
    if (geladen.error) throw new Error(geladen.error)
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll()
    return ergebnis(store.rows, gesendet)
  },

  'kataloge/konfessionen.csv': katalog('religionen'),
  'kataloge/erzieherarten.csv': katalog('erzieherarten'),
  'kataloge/telefonarten.csv': katalog('telefonarten'),
  'kataloge/entlassgruende.csv': katalog('entlassgruende'),
  'kataloge/fachklassen.csv': katalog('fachklassen'),

  'jahrgaenge.csv': async (file) => {
    const store = useJahrgaengeStore()
    store.setRows(pruefeLeer(await parseJahrgaengeCsv(file)))
    const geladen = await store.loadExisting()
    if (geladen.error) throw new Error(geladen.error)
    store.rows = markiereVorhandene(store.rows, store.existingJahrgaenge.map(j => normiere(j.kuerzel)), r => normiere(r.kuerzel))
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll()
    return ergebnis(store.rows, gesendet)
  },

  'faecher.csv': async (file) => {
    const store = useFaecherStore()
    store.setRows(pruefeLeer(await parseFaecherCsv(file)))
    const geladen = await store.loadExisting()
    if (geladen.error) throw new Error(geladen.error)
    store.validateAll()
    store.rows = markiereVorhandene(store.rows, store.existingFaecher.map(f => normiere(f.kuerzel)), r => normiere(r.kuerzel))
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll()
    return ergebnis(store.rows, gesendet)
  },

  'lehrkraefte.csv': async (file) => {
    const store = useLehrerStore()
    const { rows, unmappedHeaders } = await parseLehrerCsv(file)
    store.setRows(pruefeLeer(rows), unmappedHeaders)
    store.validateAll()
    const vorhanden = await fetchLehrkraefte()
    store.rows = markiereVorhandene(store.rows, vorhanden.map(l => normiere(l.kuerzel)), r => normiere(r.kuerzel))
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll()
    return ergebnis(store.rows, gesendet)
  },

  'lehrer-personaldaten.csv': async (file) => {
    const store = useLehrerPersonaldatenStore()
    return personImport(store, await parseLehrerPersonaldatenCsv(file))
  },
  'lehrer-abschnittsdaten.csv': async (file) => {
    const rows = await parseLehrerAbschnittsdatenCsv(file)
    // Der Server nimmt nur Stammschulen aus dem Schulenkatalog; in einem neuen Schema fehlt dort auch die eigene Schule
    const katalogMeldungen = await ergaenzeSchulenkatalog(rows.map(r => r.stammschulnummer), 'Stammschule')
    const ergebnis = await personImport(useLehrerAbschnittsdatenStore(), rows)
    return { ...ergebnis, meldungen: [...katalogMeldungen, ...ergebnis.meldungen] }
  },
  'lehrer-lehraemter.csv': async (file) => personImport(useLehraemterStore(), await parseLehraemterCsv(file)),
  'lehrer-unterrichtsfaecher.csv': async (file) => personImport(useUnterrichtsfaecherStore(), await parseUnterrichtsfaecherCsv(file)),
  'lehrer-stunden-funktionen.csv': async (file) => personImport(useLehrerEintraegeStore(), await parseLehrerEintraegeCsv(file)),

  'klassen.csv': async (file, kontext) => {
    const store = useKlassenStore()
    const jahrgaenge = useJahrgaengeStore()
    const schule = useSchuleStore()
    const alle = pruefeLeer(await parseKlassenCsv(file))
    await jahrgaenge.loadExisting()
    const lehrkraefte = await fetchLehrkraefte()

    // Die Datei kann mehrere Abschnitte enthalten (z. B. den vorherigen für Schüler mit Status 8 und 9);
    // Zeilen ohne Angabe gehören zum aktuellen Abschnitt der Dateien
    const gruppen = new Map<string, typeof alle>()
    for (const r of alle) {
      const schluessel = r.jahr.trim() && r.abschnitt.trim() ? `${r.jahr.trim()}/${r.abschnitt.trim()}` : ''
      gruppen.set(schluessel, [...(gruppen.get(schluessel) ?? []), r])
    }
    const summe: SchrittErgebnis = { angelegt: 0, geaendert: 0, vorhanden: 0, fehler: 0, meldungen: [] }
    const alleZeilen: typeof alle = []
    for (const [schluessel, zeilen] of gruppen) {
      const [jahr, nr] = schluessel.split('/')
      const abschnitt = schluessel === ''
        ? kontext.abschnitt
        : schule.abschnitte.find(a => String(a.schuljahr) === jahr && String(a.abschnitt) === nr)
      if (!abschnitt) {
        const meldung = `Der Abschnitt ${schluessel} gibt es in der Datenbank nicht`
        alleZeilen.push(...zeilen.map(z => ({ ...z, _valid: false, _errors: [meldung] })))
        summe.fehler += zeilen.length
        summe.meldungen.push(`${zeilen.length}× ${meldung}`)
        continue
      }
      store.idSchuljahresabschnitt = abschnitt.id
      store.setRows(zeilen)
      await store.loadExisting()
      store.resolveJahrgaenge(jahrgaenge.existingJahrgaenge)
      store.resolveLehrkraefte(lehrkraefte)
      store.rows = markiereVorhandene(store.rows, store.existingKlassen.map(k => normiere(k.kuerzel)), r => normiere(r.kuerzel))
      // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
      const gesendet = await store.uploadAll()
      const e = ergebnis(store.rows, gesendet)
      summe.angelegt += e.angelegt
      summe.geaendert += e.geaendert
      summe.vorhanden += e.vorhanden
      summe.fehler += e.fehler
      summe.meldungen.push(...e.meldungen)
      alleZeilen.push(...store.rows)
    }
    // Für die Nacharbeit stehen alle Zeilen im Bereich; der Abschnitt bleibt der aktuelle
    store.idSchuljahresabschnitt = kontext.abschnitt.id
    store.rows = alleZeilen
    summe.meldungen = summe.meldungen.slice(0, MAX_MELDUNGEN)
    return summe
  },

  'betriebe.csv': async (file) => {
    const store = useBetriebeStore()
    store.setBetriebeRows(pruefeLeer(await parseBetriebeCsv(file)))
    const geladen = await store.loadExisting()
    if (geladen.error) throw new Error(geladen.error)
    store.validateAllBetriebe()
    store.betriebeRows = markiereVorhandene(store.betriebeRows, store.existingBetriebe.map(b => normiere(b.name)), r => normiere(r.name))
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadBetriebe()
    return ergebnis(store.betriebeRows, gesendet)
  },

  'ansprechpartner.csv': async (file) => {
    const store = useBetriebeStore()
    store.setAnsprechpartnerRows(pruefeLeer(await parseAnsprechpartnerCsv(file)))
    const geladen = await store.loadExisting()
    if (geladen.error) throw new Error(geladen.error)
    store.validateAllAnsprechpartner()
    const apSchluessel = (betrieb: string, name: string | null, rufname: string | null) =>
      [betrieb, name, rufname].map(normiere).join('|')
    store.ansprechpartnerRows = markiereVorhandene(
      store.ansprechpartnerRows,
      store.existingAnsprechpartner.map(ap => apSchluessel(ap.betriebName, ap.name, ap.rufname)),
      r => apSchluessel(r.betriebName, r.name, r.rufname),
    )
    const gesendet = await store.uploadAnsprechpartner()
    return ergebnis(store.ansprechpartnerRows, { ...gesendet, failed: gesendet.failed + gesendet.unresolved })
  },

  'schueler-stammdaten.csv': async (file, kontext) => {
    const store = useSchuelerStore()
    store.idSchuljahresabschnitt = kontext.abschnitt.id
    const { rows, unmappedHeaders } = await parseSchuelerCsv(file)
    store.setRows(pruefeLeer(rows), unmappedHeaders)
    store.validateAll()
    const gesendet = await store.uploadAll(undefined, 'ueberspringen')
    return { ...ergebnis(store.rows, gesendet), meldungen: gesendet.ursachen.slice(0, MAX_MELDUNGEN).map(u => `${u.anzahl}× ${u.meldung}`) }
  },

  'schueler-lernabschnitte.csv': async (file) => {
    const store = useLernabschnitteStore()
    const rows = pruefeLeer(await parseSchuelerLernabschnittCsv(file))
    await legeFruehereAbschnitteAn(rows)
    await ladeLookup(store.loadSchuelerLookup(true))
    await store.setRows(rows)
    // Der Lernabschnitt entsteht mit dem Schüler; die Angaben der Datei ergänzen ihn
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll(undefined, 'ueberschreiben')
    return ergebnis(store.rows, gesendet)
  },

  'schueler-schulbesuch.csv': async (file) => {
    const store = useSchulbesuchStore()
    const rows = pruefeLeer(await parseSchuelerSchulbesuchCsv(file))
    await ladeLookup(store.loadSchuelerLookup(true))
    store.setRows(rows)
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll()
    return ergebnis(store.rows, gesendet)
  },

  'schueler-erzieher.csv': async (file) => {
    const store = useErzieherStore()
    const rows = pruefeLeer(await parseSchuelerErzieherCsv(file))
    await ladeLookup(store.loadSchuelerLookup(true))
    store.setRows(rows)
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll(undefined, 'ueberspringen')
    return ergebnis(store.rows, gesendet)
  },

  'schueler-telefonnummern.csv': async (file) => {
    const store = useTelefoneStore()
    const rows = pruefeLeer(await parseTelefonCsv(file))
    await ladeLookup(store.loadLookup(true))
    await store.setRows(rows)
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll(undefined, 'ueberspringen')
    return ergebnis(store.rows, gesendet)
  },

  'schueler-betriebe.csv': async (file) => {
    const store = useSchuelerBetriebeStore()
    const rows = pruefeLeer(await parseSchuelerBetriebeCsv(file))
    await ladeLookup(store.loadLookup(true))
    await store.setRows(rows)
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll(undefined, 'ueberspringen')
    return ergebnis(store.rows, gesendet)
  },

  'unterricht-klassen.csv': async (file, kontext) => {
    const schule = useSchuleStore()
    const rows = await parseKlassenunterrichtCsv(file)
    const kataloge = await ladeKlassenunterrichtKataloge(kontext.abschnitt.id, schule.schulform ?? '')
    pruefeKlassenunterricht(rows, kataloge, kontext.abschnitt, schule.schulform)
    const gueltig = rows.filter(r => r._valid)
    const stand = await importiereKlassenunterricht(gueltig, kontext.abschnitt.id, 'ueberspringen')
    return {
      angelegt: stand.created,
      geaendert: stand.updated,
      vorhanden: stand.skipped,
      fehler: stand.errors + (rows.length - gueltig.length),
      meldungen: meldungenAus(rows.map(r => ({ ...r, _sent: false }))),
    }
  },

  'unterricht-kurse.csv': async (file, kontext) => {
    const schule = useSchuleStore()
    const rows = await parseKurseCsv(file)
    pruefeKurse(rows, await ladeKursKataloge(rows, schule.abschnitte, kontext.abschnitt.id))
    // Vorhandene Kurse meldet die Prüfung als Doppelung; hier zählen sie als vorhanden
    for (const r of rows) if (r._vorhanden) r._errors = []
    const gesendet = await importiereKurse(rows)
    return ergebnis(rows, gesendet)
  },

  'unterricht-schueler.csv': async (file, kontext) => {
    const schule = useSchuleStore()
    const rows = await parseSchuelerUnterrichtCsv(file)
    // Lädt die Kurse neu, damit die eben angelegten Kurse gefunden werden
    pruefeSchuelerUnterricht(rows, await ladeSchuelerUnterrichtKataloge(rows, schule.abschnitte, kontext.abschnitt.id))
    const stand = await importiereSchuelerUnterricht(rows, 'ueberspringen')
    return {
      angelegt: stand.created,
      geaendert: stand.updated,
      vorhanden: stand.skipped,
      fehler: rows.filter(r => !r._valid).length,
      meldungen: meldungenAus(rows.filter(r => r._result !== 'uebersprungen').map(r => ({ ...r, _sent: false }))),
    }
  },

  'teilleistungsarten.csv': async (file) => {
    const store = useTeilleistungsartenStore()
    const rows = pruefeLeer(await parseTeilleistungsartenCsv(file))
    await store.load()
    store.setRows(rows)
    // erst senden: der Store ersetzt dabei seine Zeilen, die Meldungen stehen in den neuen
    const gesendet = await store.uploadAll()
    return ergebnis(store.rows, gesendet)
  },
}

/**
 * Legt Schulen, die im Schulenkatalog des Schemas fehlen, mit den Daten der Landesschulliste an – wie der
 * Import des Schulbesuchs. Gibt Meldungen für Schulen zurück, die sich nicht anlegen ließen.
 */
async function ergaenzeSchulenkatalog(schulnummern: string[], rolle: string): Promise<string[]> {
  const gesucht = [...new Set(schulnummern.map(n => n.trim()).filter(Boolean))]
  if (gesucht.length === 0) return []
  const vorhanden = await fetchStatistikSchulnummern()
  const fehlend = gesucht.filter(n => !vorhanden.has(n))
  if (fehlend.length === 0) return []

  const [landesschulliste, kataloge] = await Promise.all([fetchAllgemeineSchulen(), fetchAllinoneSchulenKataloge()])
  if (landesschulliste.length === 0) return [`${rolle} ${fehlend.join(', ')}: Landesschulliste konnte nicht geladen werden`]
  const meldungen: string[] = []
  for (const nummer of fehlend) {
    const schule = landesschulliste.find(s => s.SchulNr?.trim() === nummer)
    if (!schule) {
      meldungen.push(`${rolle} ${nummer} steht nicht in der Landesschulliste`)
      continue
    }
    const angelegt = await createSchuleInKatalog(nummer, schulenKatalogToSchulEintrag(schule, kataloge.schulformenMap))
    if ('error' in angelegt) meldungen.push(`${rolle} ${nummer} konnte nicht in den Schulenkatalog übernommen werden: ${angelegt.error}`)
  }
  return meldungen
}

async function ladeLookup(laden: Promise<{ error?: string }>): Promise<void> {
  const geladen = await laden
  if (geladen.error) throw new Error(`Schülerliste und Kataloge konnten nicht geladen werden: ${geladen.error}`)
}

interface PersonStore<R> {
  rows: readonly Zeile[]
  loadLookup(force?: boolean): Promise<{ error?: string }>
  setRows(rows: R[]): void
  uploadAll(): Promise<{ created: number; updated: number; skipped: number; failed: number }>
}

async function personImport<R>(store: PersonStore<R>, rows: R[]): Promise<SchrittErgebnis> {
  pruefeLeer(rows)
  const geladen = await store.loadLookup(true)
  if (geladen.error) throw new Error(`Lehrkräfte und Kataloge konnten nicht geladen werden: ${geladen.error}`)
  store.setRows(rows)
  const gesendet = await store.uploadAll()
  return ergebnis(store.rows, { sent: gesendet.created, updated: gesendet.updated, skipped: gesendet.skipped, failed: gesendet.failed })
}
