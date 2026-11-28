import type { OrtKatalogEintrag } from '@/models/ImportSchema'
import { resolveWohnortId, resolveHistorisierteId, type HistorisierterKatalog } from '@/services/katalogService'

/** Wohnort, Ortsteil und Schulgliederung einer Schülerzeile, wie sie in der Datei stehen */
export interface SchuelerZuordnungWerte {
  plz: string
  ort: string
  ortsteil: string
  schulgliederung: string
}

/** undefined = Katalog konnte nicht geladen werden */
export interface SchuelerZuordnungKataloge {
  orte?: Map<string, OrtKatalogEintrag>
  /** `${ortId}|${ortsteil lowercase}` → ID */
  ortsteile?: Map<string, number>
  schulgliederungen?: HistorisierterKatalog
  /** Schuljahr des Zielabschnitts; welche Schulgliederung gilt, hängt davon ab */
  schuljahr?: number
}

export interface SchuelerZuordnung {
  /** Teil des Stammdaten-Patches; ortsteilID null entfernt den bisherigen Ortsteil */
  adresse: { wohnortID?: number; ortsteilID?: number | null }
  /** Für den Lernabschnitts-Patch; 0 ist eine gültige ID (Gliederung „***“) */
  idSchulgliederung?: number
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

  return ergebnis
}
