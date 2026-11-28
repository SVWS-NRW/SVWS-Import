/** Planung für die Übernahme von Klassen und Abteilungen in einen neuen Schuljahresabschnitt */
import type { Schuljahresabschnitt } from './Schule'

/** Die für die Übernahme relevanten Felder aus KlassenDaten */
export interface KlasseQuelle {
  id: number
  kuerzel: string | null
  idJahrgang: number | null
  parallelitaet: string | null
  sortierung: number | null
  teilstandort: string | null
  beschreibung: string | null
  kuerzelFolgeklasse: string | null
  klassenLeitungen: number[]
  idAllgemeinbildendOrganisationsform: number | null
  idBerufsbildendOrganisationsform: number | null
  idWeiterbildungOrganisationsform: number | null
  idSchulgliederung: number | null
  idKlassenart: number | null
  idFachklasse: number | null
  verwendungAnkreuzkompetenzen?: boolean
  beginnSommersemester?: boolean
  istJva?: boolean
  istReformpaedagogik?: boolean
}

export interface AbteilungQuelle {
  id: number
  bezeichnung: string
  idAbteilungsleiter: number | null
  raum: string | null
  email: string | null
  durchwahl: string | null
  istSichtbar?: boolean
  sortierung?: number
  klassenzuordnungen: { idKlasse: number }[]
}

export interface KlassenPlan {
  quelle: KlasseQuelle
  /** Klasse im Quellabschnitt, die Vorgängerin der neuen Klasse wird */
  idVorgaengerklasse: number | null
  idsKlassenleitung: number[]
}

/**
 * Wechselt der neue Abschnitt die Klassen? In Schulen mit Schuljahresbetrieb nur zum 1. Halbjahr,
 * am Weiterbildungskolleg (Semesterbetrieb) bei jedem Abschnitt.
 */
export function istKlassenwechsel(neu: Pick<Schuljahresabschnitt, 'abschnitt'>, schulform: string | null): boolean {
  return schulform === 'WB' || neu.abschnitt === 1
}

/**
 * Die neue Klassenliste entspricht der bisherigen. Ohne Klassenwechsel ist jede Klasse ihre eigene
 * Vorgängerin. Beim Wechsel ist es die Klasse, deren Folgeklasse das Kürzel der neuen ist (05a → 06a);
 * von ihr wandert auch die Klassenleitung mit. Ist das nicht eindeutig, bleibt beides leer.
 */
export function planeKlassen(
  quellen: KlasseQuelle[],
  klassenwechsel: boolean,
): { plan: KlassenPlan[]; hinweise: string[] } {
  const hinweise: string[] = []
  const mehrdeutig: string[] = []

  const plan = quellen.map((quelle): KlassenPlan => {
    let vorgaenger: KlasseQuelle | undefined = quelle
    if (klassenwechsel) {
      const kandidaten = quellen.filter(q => !!quelle.kuerzel && q.kuerzelFolgeklasse === quelle.kuerzel)
      if (kandidaten.length > 1) mehrdeutig.push(quelle.kuerzel ?? String(quelle.id))
      vorgaenger = kandidaten.length === 1 ? kandidaten[0] : undefined
    }
    return {
      quelle,
      idVorgaengerklasse: vorgaenger?.id ?? null,
      idsKlassenleitung: vorgaenger?.klassenLeitungen ?? [],
    }
  })

  if (klassenwechsel && quellen.length > 0 && !quellen.some(q => q.kuerzelFolgeklasse)) {
    hinweise.push('Im vorherigen Abschnitt sind keine Folgeklassen gepflegt, daher wurden keine Klassenleitungen und Vorgängerklassen übernommen.')
  } else if (mehrdeutig.length > 0) {
    hinweise.push(`Mehrere Vorgängerklassen, daher ohne Klassenleitung: ${mehrdeutig.join(', ')}`)
  }

  return { plan, hinweise }
}

/** Das Organisationsform-Feld, das der Server für die Schulform annimmt */
function organisationsform(q: KlasseQuelle, schulform: string | null): Record<string, number> {
  const allgemein = ['idAllgemeinbildendOrganisationsform', q.idAllgemeinbildendOrganisationsform] as const
  const beruf = ['idBerufsbildendOrganisationsform', q.idBerufsbildendOrganisationsform] as const
  const kandidaten =
    schulform === 'WB' ? [['idWeiterbildungOrganisationsform', q.idWeiterbildungOrganisationsform] as const]
      : schulform === 'BK' || schulform === 'SB' ? [beruf]
        // Diese Schulformen sind zugleich allgemein- und berufsbildend
        : ['FW', 'HI', 'KS', 'WF'].includes(schulform ?? '') ? [allgemein, beruf]
          : [allgemein]
  const treffer = kandidaten.find(([, id]) => id !== null && id !== undefined)
  return treffer ? { [treffer[0]]: treffer[1] as number } : {}
}

/** Request-Body für POST /klassen/create; leere Werte werden weggelassen, damit der Server Standards setzt */
export function klasseUebernahmePayload(
  plan: KlassenPlan,
  idSchuljahresabschnitt: number,
  schulform: string | null,
): Record<string, unknown> {
  const q = plan.quelle
  const werte: Record<string, unknown> = {
    idSchuljahresabschnitt,
    kuerzel: q.kuerzel,
    idJahrgang: q.idJahrgang,
    parallelitaet: /^[A-Z]$/.test(q.parallelitaet ?? '') ? q.parallelitaet : null,
    sortierung: q.sortierung,
    teilstandort: q.teilstandort?.trim() || null,
    beschreibung: q.beschreibung,
    idVorgaengerklasse: plan.idVorgaengerklasse,
    idSchulgliederung: q.idSchulgliederung,
    idKlassenart: q.idKlassenart,
    idFachklasse: q.idFachklasse,
    verwendungAnkreuzkompetenzen: q.verwendungAnkreuzkompetenzen,
    beginnSommersemester: q.beginnSommersemester,
    istJva: q.istJva,
    istReformpaedagogik: q.istReformpaedagogik,
    ...organisationsform(q, schulform),
  }
  return Object.fromEntries(Object.entries(werte).filter(([, v]) => v !== null && v !== undefined))
}

/** Request-Body für POST /schule/abteilungen/{idSchuljahresabschnitt} (ohne Klassenzuordnungen) */
export function abteilungUebernahmePayload(a: AbteilungQuelle): Record<string, unknown> {
  const werte: Record<string, unknown> = {
    bezeichnung: a.bezeichnung,
    idAbteilungsleiter: a.idAbteilungsleiter,
    raum: a.raum,
    email: a.email,
    durchwahl: a.durchwahl,
    istSichtbar: a.istSichtbar,
    sortierung: a.sortierung,
  }
  return Object.fromEntries(Object.entries(werte).filter(([, v]) => v !== null && v !== undefined))
}
