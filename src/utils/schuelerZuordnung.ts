import type { OrtKatalogEintrag } from '@/models/ImportSchema'
import { resolveWohnortId, resolveHistorisierteId, type HistorisierterKatalog } from '@/services/katalogService'

/** Angaben einer Schülerzeile, die auf Einträge in SVWS verweisen, wie sie in der Datei stehen */
export interface SchuelerZuordnungWerte {
  plz: string
  ort: string
  ortsteil: string
  schulgliederung: string
  klasse: string
  jahrgang: string
}

/** undefined = Katalog konnte nicht geladen werden */
export interface SchuelerZuordnungKataloge {
  orte?: Map<string, OrtKatalogEintrag>
  /** `${ortId}|${ortsteil lowercase}` → ID */
  ortsteile?: Map<string, number>
  schulgliederungen?: HistorisierterKatalog
  /** Schuljahr des Zielabschnitts; welche Schulgliederung gilt, hängt davon ab */
  schuljahr?: number
  /** Anzeigename des Zielabschnitts für Fehlermeldungen */
  abschnittBezeichnung?: string
  /** Klassen des Zielabschnitts: kuerzel (lowercase) → ID */
  klassen?: Map<string, number>
  /** kuerzel (lowercase) → ID */
  jahrgaenge?: Map<string, number>
}

export interface SchuelerZuordnung {
  /** Teil des Stammdaten-Patches; ortsteilID null entfernt den bisherigen Ortsteil */
  adresse: { wohnortID?: number; ortsteilID?: number | null }
  /** Für den Lernabschnitts-Patch; 0 ist eine gültige ID (Gliederung „***“) */
  idSchulgliederung?: number
  klassenID?: number
  jahrgangID?: number
  /** Angaben der Zeile, die nicht übertragen werden könnten */
  fehler: string[]
}

export const ortsteilSchluessel = (idOrt: number, ortsteil: string) => `${idOrt}|${ortsteil.trim().toLowerCase()}`

/**
 * @param vorhanden bisherige Adresse beim Überschreiben eines Schülers, beim Neuanlegen weglassen
 */
export function loeseSchuelerZuordnung(
  werte: SchuelerZuordnungWerte,
  kataloge: SchuelerZuordnungKataloge,
  vorhanden?: { wohnortID: number | null },
): SchuelerZuordnung {
  const ergebnis: SchuelerZuordnung = { adresse: {}, fehler: [] }
  const plz = werte.plz?.trim() ?? ''
  const ort = werte.ort?.trim() ?? ''
  const ortsteil = werte.ortsteil?.trim() ?? ''
  const gliederung = werte.schulgliederung?.trim() ?? ''

  const wohnortID = kataloge.orte ? resolveWohnortId(kataloge.orte, plz, ort) : null

  if (ortsteil) {
    // Ohne PLZ und Ort in der Zeile gilt der Ortsteil für den bisherigen Wohnort
    const idOrt = plz || ort ? wohnortID : vorhanden?.wohnortID ?? null
    const idOrtsteil = idOrt === null ? undefined : kataloge.ortsteile?.get(ortsteilSchluessel(idOrt, ortsteil))
    if (!kataloge.ortsteile) {
      ergebnis.fehler.push('Ortsteilkatalog konnte nicht geladen werden')
    } else if (idOrt === null) {
      ergebnis.fehler.push(`Ortsteil „${ortsteil}“: Wohnort fehlt oder steht nicht im Ortskatalog (PLZ und Ort prüfen)`)
    } else if (idOrtsteil === undefined) {
      ergebnis.fehler.push(`Ortsteil „${ortsteil}“ ist zum Wohnort nicht im Ortsteilkatalog`)
    } else {
      ergebnis.adresse = { wohnortID: idOrt, ortsteilID: idOrtsteil }
    }
  } else if (wohnortID !== null) {
    ergebnis.adresse = { wohnortID }
    // Der bisherige Ortsteil bleibt nur erhalten, wenn sich der Wohnort nicht ändert; der Server entfernt ihn nicht selbst
    if (vorhanden && vorhanden.wohnortID !== wohnortID) ergebnis.adresse.ortsteilID = null
  }

  if (gliederung) {
    if (!kataloge.schulgliederungen) {
      ergebnis.fehler.push('Katalog der Schulgliederungen konnte nicht geladen werden')
    } else if (!kataloge.schuljahr) {
      ergebnis.fehler.push(`Schulgliederung „${gliederung}“: Schuljahr des Zielabschnitts ist unbekannt`)
    } else {
      const id = resolveHistorisierteId(kataloge.schulgliederungen, gliederung, kataloge.schuljahr)
      if (id === null) ergebnis.fehler.push(`Schulgliederung „${gliederung}“ ist im Schuljahr ${kataloge.schuljahr} nicht gültig`)
      else ergebnis.idSchulgliederung = id
    }
  }

  const perKuerzel = (wert: string | undefined, katalog: Map<string, number> | undefined, nichtGeladen: string, unbekannt: (w: string) => string) => {
    const kuerzel = wert?.trim() ?? ''
    if (!kuerzel) return undefined
    const id = katalog?.get(kuerzel.toLowerCase())
    if (!katalog) ergebnis.fehler.push(nichtGeladen)
    else if (id === undefined) ergebnis.fehler.push(unbekannt(kuerzel))
    return id
  }
  const abschnitt = kataloge.abschnittBezeichnung
    ? `Schuljahresabschnitt ${kataloge.abschnittBezeichnung}`
    : 'gewählten Schuljahresabschnitt'
  const klassenID = perKuerzel(werte.klasse, kataloge.klassen,
    'Klassen des Schuljahresabschnitts konnten nicht geladen werden',
    // Ohne jede Klasse bewusst ohne Kürzel: alle Zeilen haben dieselbe Ursache und werden zusammengefasst
    w => kataloge.klassen?.size === 0
      ? `Im ${abschnitt} sind in SVWS noch keine Klassen angelegt. Bitte zuerst die Klassen für diesen Abschnitt anlegen (Bereich „Klassen“) oder einen anderen Abschnitt wählen`
      : `Klasse „${w}“ ist im ${abschnitt} in SVWS nicht angelegt. Bitte die Klasse zuerst anlegen (Bereich „Klassen“) oder den gewählten Abschnitt prüfen`)
  if (klassenID !== undefined) ergebnis.klassenID = klassenID
  const jahrgangID = perKuerzel(werte.jahrgang, kataloge.jahrgaenge,
    'Jahrgänge konnten nicht geladen werden',
    w => `Jahrgang „${w}“ ist in SVWS nicht angelegt. Bitte den Jahrgang zuerst anlegen (Bereich „Jahrgänge“)`)
  if (jahrgangID !== undefined) ergebnis.jahrgangID = jahrgangID

  return ergebnis
}

/**
 * Vorabprüfung aller Zeilen: je ein Hinweis zu fehlenden Klassen und Jahrgängen.
 * Nicht geladene Kataloge (undefined) werden hier nicht geprüft.
 */
export function pruefeKlassenUndJahrgaenge(
  zeilen: { klasse?: string; jahrgang?: string }[],
  kataloge: Pick<SchuelerZuordnungKataloge, 'klassen' | 'jahrgaenge' | 'abschnittBezeichnung'>,
): string[] {
  const finde = (feld: 'klasse' | 'jahrgang', katalog: Map<string, number> | undefined) => {
    const fehlend = new Map<string, string>()
    let anzahl = 0
    if (katalog) {
      for (const zeile of zeilen) {
        const kuerzel = zeile[feld]?.trim() ?? ''
        if (!kuerzel || katalog.has(kuerzel.toLowerCase())) continue
        fehlend.set(kuerzel.toLowerCase(), kuerzel)
        anzahl++
      }
    }
    const liste = [...fehlend.values()].sort((a, b) => a.localeCompare(b, 'de', { numeric: true })).join(', ')
    return { anzahl, liste }
  }

  const abschnitt = kataloge.abschnittBezeichnung
    ? `Schuljahresabschnitt ${kataloge.abschnittBezeichnung}`
    : 'gewählten Schuljahresabschnitt'
  const hinweise: string[] = []

  const klassen = finde('klasse', kataloge.klassen)
  if (klassen.anzahl > 0) {
    const ursache = kataloge.klassen?.size === 0
      ? `Im ${abschnitt} sind in SVWS noch keine Klassen angelegt. Benötigt werden: ${klassen.liste}.`
      : `Im ${abschnitt} fehlen in SVWS diese Klassen: ${klassen.liste}.`
    hinweise.push(`${ursache} Betroffene Zeilen: ${klassen.anzahl}. Bitte die Klassen zuerst anlegen (Bereich „Klassen“) oder den gewählten Abschnitt prüfen.`)
  }

  const jahrgaenge = finde('jahrgang', kataloge.jahrgaenge)
  if (jahrgaenge.anzahl > 0) {
    hinweise.push(`In SVWS fehlen diese Jahrgänge: ${jahrgaenge.liste}. Betroffene Zeilen: ${jahrgaenge.anzahl}. Bitte die Jahrgänge zuerst anlegen (Bereich „Jahrgänge“).`)
  }
  return hinweise
}
