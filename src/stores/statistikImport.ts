import { acceptHMRUpdate, defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useAuthStore } from './auth'
import { useSchuleStore } from './schule'
import { createSchuljahresabschnitt } from '@/services/svwsService'
import { abschnittLabel, vergleicheAbschnitte } from '@/models/Schule'
import { existiertSchema, initialisiereSchule, legeSchemaAn, setzeAdminKennwort } from '@/services/schemaService'
import { toAppError } from '@/services/errorService'
import { parseKlassenCsv } from '@/utils/csvParser'
import { GESAMTIMPORT_SCHRITTE, type SchrittErgebnis } from '@/composables/gesamtimportSchritte'
import {
  ANLAGE_SCHRITTE,
  SCHEMA_ADMIN,
  ordneDateienZu,
  zaehleDatenzeilen,
  type AnlageSchritt,
  type BenutzerKennwort,
  type ErkannteDatei,
  type SchemaAnlage,
  type SchrittStatus,
} from '@/models/StatistikImport'

export interface DateiImport {
  status: SchrittStatus
  ergebnis?: SchrittErgebnis
  fehler?: string
}

/**
 * Statistik-Datenbank aufbauen: erst neues Schema anlegen, mit der Schulnummer initialisieren und als
 * „Admin“ anmelden, dann alle CSV-Dateien des Fremdprogramms in einem Lauf importieren.
 * Kennwörter werden hier nie abgelegt.
 */
export const useStatistikImportStore = defineStore('statistikImport', () => {
  const auth = useAuthStore()

  /** Server aus dem Anmeldeformular */
  const serverUrl = ref('')

  const schritte = ref<AnlageSchritt[]>(neueSchritte())
  const laeuft = ref(false)
  const serverLog = ref<string[]>([])
  /** Schema, das in dieser Sitzung angelegt und initialisiert wurde */
  const angelegtesSchema = ref<string | null>(null)
  const schule = ref<{ schulnummer: number; bezeichnung: string; schulform: string } | null>(null)

  const ordnerName = ref('')
  const dateien = ref<ErkannteDatei[]>([])
  const unbekannteDateien = ref<string[]>([])
  const importStatus = ref<Record<string, DateiImport>>({})
  const importFehler = ref('')
  const importFertig = ref(false)

  const fehlendePflichtdateien = computed(() => dateien.value.filter(d => d.pflicht && !d.datei))
  const anzahlGefunden = computed(() => dateien.value.filter(d => d.datei).length)
  const ordnerBereit = computed(() => anzahlGefunden.value > 0 && fehlendePflichtdateien.value.length === 0)

  function neueSchritte(): AnlageSchritt[] {
    return ANLAGE_SCHRITTE.map(s => ({ ...s, status: 'offen' }))
  }

  function setze(id: AnlageSchritt['id'], status: AnlageSchritt['status'], meldung?: string): void {
    const s = schritte.value.find(x => x.id === id)
    if (s) Object.assign(s, { status, meldung })
  }

  function setzeServer(url: string): void {
    if (url !== serverUrl.value) reset()
    serverUrl.value = url
  }

  /**
   * Legt das Schema an, initialisiert die Schule und meldet sich als „Admin“ daran an. Bricht beim
   * ersten Fehler ab; ein bereits vorhandenes Schema wird nie verändert.
   */
  async function anlegen(anlage: SchemaAnlage, root: BenutzerKennwort): Promise<boolean> {
    const baseUrl = serverUrl.value
    const schema = anlage.schema.trim()
    schritte.value = neueSchritte()
    serverLog.value = []
    angelegtesSchema.value = null
    schule.value = null
    let schritt: AnlageSchritt['id'] = 'pruefen'
    try {
      setze('pruefen', 'laeuft')
      if (await existiertSchema(baseUrl, root, schema)) {
        setze('pruefen', 'fehler', `Das Schema „${schema}“ gibt es bereits. Es wird nicht verändert.`)
        return false
      }
      setze('pruefen', 'ok', 'root-Zugang gültig, Schema-Name frei')

      schritt = 'anlegen'
      setze('anlegen', 'laeuft', 'Das kann einige Minuten dauern …')
      const ergebnis = await legeSchemaAn(baseUrl, root, schema, {
        user: anlage.schemaBenutzer.trim(),
        password: anlage.schemaKennwort,
      })
      serverLog.value = ergebnis.log
      if (!ergebnis.success) {
        setze('anlegen', 'fehler', 'Der Server konnte das Schema nicht anlegen, siehe Protokoll.')
        return false
      }
      setze('anlegen', 'ok', `Schema „${schema}“ mit Datenbankbenutzer „${anlage.schemaBenutzer.trim()}“ angelegt`)
      angelegtesSchema.value = schema

      schritt = 'initialisieren'
      setze('initialisieren', 'laeuft')
      const schulnummer = Number(anlage.schulnummer.trim())
      const stammdaten = await initialisiereSchule(baseUrl, schema, schulnummer)
      schule.value = {
        schulnummer,
        bezeichnung: [stammdaten.bezeichnung1, stammdaten.bezeichnung2].filter(Boolean).join(', '),
        schulform: stammdaten.schulform ?? '',
      }
      setze('initialisieren', 'ok', `${schule.value.bezeichnung || 'Schule'} (${schulnummer}, Schulform ${schule.value.schulform})`)

      schritt = 'kennwort'
      if (anlage.adminKennwort) {
        setze('kennwort', 'laeuft')
        await setzeAdminKennwort(baseUrl, schema, anlage.adminKennwort)
        setze('kennwort', 'ok')
      } else {
        setze('kennwort', 'uebersprungen', 'Kein Kennwort angegeben: „Admin“ hat im neuen Schema kein Kennwort.')
      }

      schritt = 'anmelden'
      setze('anmelden', 'laeuft')
      const schuleStore = useSchuleStore()
      auth.disconnect()
      schuleStore.reset()
      const verbunden = await auth.connect({ baseUrl, schema, username: SCHEMA_ADMIN, password: anlage.adminKennwort })
      if (!verbunden) {
        setze('anmelden', 'fehler', `Anmeldung fehlgeschlagen: ${auth.error ?? 'unbekannter Fehler'}`)
        return false
      }
      await schuleStore.fetch()
      setze('anmelden', 'ok', `Angemeldet als „${SCHEMA_ADMIN}“ am Schema „${schema}“`)

      // Die Statistik liegt im 1. Halbjahr; Schüler mit Status 8 und 9 haben ihren Abschluss im vorherigen Abschnitt
      schritt = 'vorigerAbschnitt'
      setze('vorigerAbschnitt', 'laeuft')
      await legeVorigenAbschnittAn(schuleStore)
      return true
    } catch (e) {
      const fehler = toAppError(e, 'statistikImport')
      console.error(`[statistikImport] ${fehler.messageTechnical}`)
      setze(schritt, 'fehler', meldungFuer(schritt, e, fehler.messageUser))
      return false
    }
  }

  /**
   * Legt den Abschnitt vor dem aktuellen der Schule an, falls es ihn noch nicht gibt. Der Server legt
   * Abschnitte nur lückenlos vor dem ersten vorhandenen an; er ist im neuen Schema der aktuelle.
   */
  async function legeVorigenAbschnittAn(schuleStore: ReturnType<typeof useSchuleStore>): Promise<void> {
    const aktuell = schuleStore.abschnittForId(schuleStore.aktuellerAbschnittId ?? -1)
    if (!aktuell) throw new Error('Der aktuelle Schuljahresabschnitt der Schule ist nicht bekannt.')
    if (aktuell.idVorigerAbschnitt != null) {
      setze('vorigerAbschnitt', 'uebersprungen', 'Der vorherige Abschnitt ist schon vorhanden.')
      return
    }
    const erster = [...schuleStore.abschnitte].sort(vergleicheAbschnitte)[0]
    if (erster.id !== aktuell.id) {
      // Vor dem aktuellen liegt schon ein Abschnitt, ohne dass er verknüpft ist
      setze('vorigerAbschnitt', 'uebersprungen', 'Vor dem aktuellen Abschnitt gibt es schon einen Abschnitt.')
      return
    }
    const ergebnis = await createSchuljahresabschnitt('vor-erstem')
    if (!ergebnis.success) throw new Error(ergebnis.error ?? 'Der Server hat den Abschnitt nicht angelegt.')
    await schuleStore.fetch()
    setze('vorigerAbschnitt', 'ok', ergebnis.abschnitt ? `${abschnittLabel(ergebnis.abschnitt)} angelegt` : 'Angelegt')
  }

  function meldungFuer(schritt: AnlageSchritt['id'], e: unknown, standard: string): string {
    const status = (e as { response?: { status?: number } })?.response?.status
    if (schritt === 'pruefen' && status === 401) return 'Anmeldung als root fehlgeschlagen: Benutzername oder Kennwort falsch.'
    if (schritt === 'pruefen' && status === 403) return 'Der Benutzer hat keine root-Rechte auf der Datenbank.'
    if (schritt === 'initialisieren' && status === 404) return `Die Schulnummer gibt es nicht im Katalog der Schulen: ${standard}`
    return standard
  }

  /** Schuljahresabschnitt der Dateien: der jüngste der Klassendatei, sonst der aktuelle der Schule */
  async function bestimmeAbschnitt() {
    const schuleStore = useSchuleStore()
    const klassen = dateien.value.find(d => d.pfad === 'klassen.csv')?.datei
    // Die Datei kann auch vorherige Abschnitte enthalten; maßgeblich ist der jüngste
    const zeile = klassen
      ? (await parseKlassenCsv(klassen)).filter(r => r.jahr && r.abschnitt)
        .sort((a, b) => Number(b.jahr) - Number(a.jahr) || Number(b.abschnitt) - Number(a.abschnitt))[0]
      : undefined
    if (!zeile) {
      const aktuell = schuleStore.abschnittForId(schuleStore.aktuellerAbschnittId ?? -1)
      if (!aktuell) throw new Error('Der aktuelle Schuljahresabschnitt der Schule ist nicht bekannt.')
      return aktuell
    }
    const passend = schuleStore.abschnitte.find(a => String(a.schuljahr) === zeile.jahr && String(a.abschnitt) === zeile.abschnitt)
    if (!passend) {
      throw new Error(`Die Dateien gehören zum Abschnitt ${zeile.jahr}/${zeile.abschnitt}, den es in der Datenbank nicht gibt.`)
    }
    return passend
  }

  /** Bereit zum Import: Schema angelegt, daran angemeldet und Ordner mit allen Pflichtdateien gewählt */
  const importBereit = computed(() =>
    angelegtesSchema.value !== null && auth.isConnected && auth.schema === angelegtesSchema.value && ordnerBereit.value)

  /** Importiert alle gefundenen Dateien der Reihe nach in das neue Schema */
  async function importiereAlle(): Promise<boolean> {
    importFehler.value = ''
    importFertig.value = false
    importStatus.value = Object.fromEntries(dateien.value.filter(d => d.datei).map(d => [d.pfad, { status: 'offen' as const }]))

    let abschnitt
    try {
      abschnitt = await bestimmeAbschnitt()
    } catch (e) {
      importFehler.value = toAppError(e, 'statistikImport').messageUser
      return false
    }

    for (const d of dateien.value) {
      if (!d.datei) continue
      const schritt = GESAMTIMPORT_SCHRITTE[d.pfad]
      importStatus.value[d.pfad] = { status: 'laeuft' }
      try {
        const ergebnis = await schritt(d.datei, { abschnitt })
        importStatus.value[d.pfad] = { status: ergebnis.fehler > 0 ? 'fehler' : 'ok', ergebnis }
      } catch (e) {
        const fehler = toAppError(e, 'statistikImport')
        console.error(`[statistikImport] ${d.pfad}: ${fehler.messageTechnical}`)
        importStatus.value[d.pfad] = { status: 'fehler', fehler: fehler.messageUser }
      }
    }
    importFertig.value = true
    return true
  }

  /** Schritt 1: Schema anlegen, Schule initialisieren und am neuen Schema anmelden */
  async function schemaAnlegen(anlage: SchemaAnlage, root: BenutzerKennwort): Promise<boolean> {
    laeuft.value = true
    try {
      return await anlegen(anlage, root)
    } finally {
      laeuft.value = false
    }
  }

  /**
   * Schritt 2: alle Dateien des Ordners importieren. Lässt sich wiederholen, z. B. nach Korrektur der
   * Dateien; schon angelegte Einträge erkennt jeder Schritt und legt sie nicht noch einmal an.
   */
  async function importieren(): Promise<boolean> {
    if (!importBereit.value) return false
    laeuft.value = true
    try {
      return await importiereAlle()
    } finally {
      laeuft.value = false
    }
  }

  async function ordnerEinlesen(files: File[]): Promise<void> {
    const erster = files[0]?.webkitRelativePath ?? ''
    ordnerName.value = erster.includes('/') ? erster.split('/')[0] : ''
    const { erkannt, unbekannt } = ordneDateienZu(files)
    await Promise.all(erkannt.map(async d => { if (d.datei) d.zeilen = await zaehleDatenzeilen(d.datei) }))
    dateien.value = erkannt
    unbekannteDateien.value = unbekannt
    importStatus.value = {}
    importFertig.value = false
  }

  function reset(): void {
    schritte.value = neueSchritte()
    serverLog.value = []
    angelegtesSchema.value = null
    schule.value = null
    ordnerName.value = ''
    dateien.value = []
    unbekannteDateien.value = []
    importStatus.value = {}
    importFehler.value = ''
    importFertig.value = false
  }

  return {
    serverUrl, schritte, laeuft, serverLog, angelegtesSchema, schule,
    ordnerName, dateien, unbekannteDateien, fehlendePflichtdateien, anzahlGefunden, ordnerBereit,
    importStatus, importFehler, importFertig, importBereit,
    setzeServer, schemaAnlegen, importieren, ordnerEinlesen, reset,
  }
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useStatistikImportStore, import.meta.hot))
}
