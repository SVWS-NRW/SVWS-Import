import { acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchBetriebe,
  createBetrieb,
  fetchLehrkraefte,
  fetchBeschaeftigungsarten,
  fetchSchuelerBetriebe,
  createSchuelerBetrieb,
  patchSchuelerBetrieb,
  type UploadResult,
} from '@/services/svwsService'
import { fetchOrteKatalog } from '@/services/katalogService'
import type { ImportDaten } from '@/models/SchuelerImportZeile'
import type { BetriebDetails, BetriebImportRow } from '@/models/Betriebe'
import type { SchuelerBetriebImportRow, BetriebEntscheidung, BetriebAngaben, NeuerBetrieb } from '@/models/SchuelerBetrieb'
import { defineEintragStore } from '@/stores/eintragImport'
import { buildKatalogVerzeichnis, norm } from '@/utils/schuelerAbgleich'
import {
  pruefeSchuelerBetrieb,
  sammleNeueBetriebe,
  anlageZeilen,
  fasseAngabenZusammen,
  type SchuelerBetriebKataloge,
} from '@/utils/schuelerBetriebPruefung'

/** Zuletzt geladene Kataloge, für den Dialog und das Anlegen von Betrieben */
export const betriebKataloge = ref<SchuelerBetriebKataloge | null>(null)
/** Anzahl der seit dem Zurücksetzen angelegten Betriebe, für die Ergebnismeldung */
export const angelegteBetriebe = ref(0)

const alleZeilen = (): SchuelerBetriebImportRow[] => useSchuelerBetriebeStore().rows as SchuelerBetriebImportRow[]

export function neueBetriebe(rows: SchuelerBetriebImportRow[]): NeuerBetrieb[] {
  return betriebKataloge.value ? sammleNeueBetriebe(rows, betriebKataloge.value) : []
}

export function betriebEntscheidungen(rows: SchuelerBetriebImportRow[]): Map<string, BetriebEntscheidung> {
  return new Map(rows.flatMap(r =>
    r._neuerBetrieb && r._entscheidung?.schluessel === r._neuerBetrieb ? [[r._neuerBetrieb, r._entscheidung.wahl] as const] : [],
  ))
}

/** Ersetzt alle Entscheidungen zu den offenen Betrieben der geladenen Datei */
export function setBetriebEntscheidungen(neu: Map<string, BetriebEntscheidung>): void {
  for (const row of alleZeilen()) {
    if (row._sent || !row._neuerBetrieb) continue
    const wahl = neu.get(row._neuerBetrieb)
    row._entscheidung = wahl ? { schluessel: row._neuerBetrieb, wahl } : null
  }
  useSchuelerBetriebeStore().resolveAndValidate()
}

function alsBetriebZeile(angaben: BetriebAngaben): BetriebImportRow {
  return {
    _id: '', _valid: true, _errors: [], _sent: false,
    name: angaben.name, nameZusatz: '', bemerkungen: '', branche: '',
    strasse: angaben.strasse, hausnummer: angaben.hausnummer, hausnummerZusatz: '',
    plz: angaben.plz, ort: angaben.ort,
    telefon1: angaben.telefon, telefon2: '', fax: '', eMail: '',
    istAusbildungsbetrieb: '', istMassnahmentraeger: '', belehrungNachISGErforderlich: '',
    erweitertesFuehrungszeugnisErforderlich: '', bietetPraktikumsplaetzeAn: '',
  }
}

/** Legt einen vorgemerkten Betrieb erst unmittelbar vor dem ersten Eintrag an, der ihn braucht */
async function mitBetrieb(daten: ImportDaten, sende: (fertig: ImportDaten) => Promise<UploadResult>): Promise<UploadResult> {
  const { neuerBetrieb, ...rest } = daten
  if (typeof neuerBetrieb !== 'string') return sende(rest)
  const kataloge = betriebKataloge.value
  const zeilen = kataloge ? anlageZeilen(neuerBetrieb, alleZeilen(), kataloge) : null
  if (!kataloge || !zeilen) return { success: false, error: 'Der Betrieb ist nicht mehr zum Anlegen vorgemerkt' }

  const { angaben } = fasseAngabenZusammen(zeilen)
  const result = await createBetrieb(alsBetriebZeile(angaben), kataloge.orte)
  // Eine ID trotz Fehler bedeutet: angelegt, aber die Adresse fehlt
  if (!result.id) return { success: false, error: `Betrieb konnte nicht angelegt werden: ${result.error ?? 'keine ID erhalten'}` }
  const id = result.id

  const betrieb: BetriebDetails = {
    id, name: angaben.name, nameZusatz: null, branche: null,
    strasse: angaben.strasse || null, hausnummer: angaben.hausnummer || null,
    idOrt: result.success ? kataloge.orte.get(`${angaben.plz}|${angaben.ort.toLowerCase()}`)?.id ?? null : null,
    telefon1: angaben.telefon || null, eMail: null, ansprechpartner: [],
  }
  kataloge.betriebe.push(betrieb)
  kataloge.betriebVerzeichnis = buildKatalogVerzeichnis(kataloge.betriebe.map(b => ({ id: b.id, namen: [b.name] })))
  angelegteBetriebe.value++
  // Auch nicht ausgewählte Zeilen aller Schreibweisen verweisen jetzt auf den vorhandenen Betrieb
  for (const row of zeilen) {
    row._entscheidung = { schluessel: norm(row.betrieb), wahl: { typ: 'angelegt', id } }
    row._neuerBetrieb = null
  }
  if (!result.success) return { success: false, error: `${result.error} (bitte im SVWS-Client ergänzen und die Zeile erneut senden)` }
  return sende({ ...rest, idBetrieb: id })
}

async function ladeKataloge(): Promise<SchuelerBetriebKataloge> {
  const [betriebe, orte, lehrer, arten] = await Promise.all([
    fetchBetriebe(),
    fetchOrteKatalog(),
    fetchLehrkraefte(),
    // Nur für die Spalte Beschäftigungsart nötig; ein Fehler soll den Import nicht verhindern
    fetchBeschaeftigungsarten().catch(() => null),
  ])
  betriebKataloge.value = {
    betriebe,
    betriebVerzeichnis: buildKatalogVerzeichnis(betriebe.map(b => ({ id: b.id, namen: [b.name] }))),
    orte,
    ortNachId: new Map([...orte.values()].map(o => [o.id, o])),
    lehrer: new Map(lehrer.map(l => [norm(l.kuerzel), l.id])),
    beschaeftigungsarten: arten && buildKatalogVerzeichnis(arten.map(a => ({ id: a.id, namen: [a.bezeichnung] }))),
  }
  // Der Zugriff über die ref liefert die reaktive Fassung, die beim Anlegen ergänzt wird
  return betriebKataloge.value
}

export const useSchuelerBetriebeStore = defineEintragStore<'schuelerBetriebe', SchuelerBetriebImportRow, SchuelerBetriebKataloge>('schuelerBetriebe', {
  ladeKataloge,
  pruefe: (row, kataloge) => pruefeSchuelerBetrieb(row, kataloge, alleZeilen()),
  schluessel: (daten) => {
    const betrieb = daten.idBetrieb ?? daten.neuerBetrieb
    return betrieb === undefined ? null : `${betrieb}|${daten.vertragsbeginn ?? ''}`
  },
  doppelt: { feld: 'betrieb', text: 'Dieser Betrieb steht für den Schüler mit demselben Vertragsbeginn mehrfach in der Datei' },
  mehrdeutig: 'Beim Schüler gibt es mehrere Einträge zu diesem Betrieb und Vertragsbeginn – bitte im SVWS-Client ändern',
  suche: async (idSchueler, daten) => {
    // Zu einem noch nicht angelegten Betrieb kann es keinen Eintrag geben
    if (daten.neuerBetrieb !== undefined) return { art: 'keiner' }
    const treffer = (await fetchSchuelerBetriebe(idSchueler))
      .filter(e => e.idBetrieb === daten.idBetrieb && (e.vertragsbeginn ?? '') === (daten.vertragsbeginn ?? ''))
    if (treffer.length === 0) return { art: 'keiner' }
    if (treffer.length > 1) return { art: 'mehrdeutig' }
    return { art: 'einer', ueberschreibe: (neu) => patchSchuelerBetrieb(treffer[0].id, neu) }
  },
  legeAn: (idSchueler, daten) => mitBetrieb(daten, (fertig) => createSchuelerBetrieb(idSchueler, fertig)),
})

/** Namen der Betriebe im Katalog, alphabetisch, für die Auswahl im Dialog */
export const betriebListe = computed(() =>
  [...(betriebKataloge.value?.betriebe ?? [])].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'de')),
)

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSchuelerBetriebeStore, import.meta.hot))
}
