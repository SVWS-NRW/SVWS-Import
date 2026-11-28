import type { ImportDaten } from '@/models/SchuelerImportZeile'
import {
  TELEFONNUMMER_MAX_LAENGE,
  TELEFON_BEMERKUNG_MAX_LAENGE,
  type SchuelerTelefonImportRow,
} from '@/models/SchuelerTelefon'
import { parseJaNein, jaNeinFehler } from '@/utils/jaNein'
import { norm, resolveKatalogEintrag, type KatalogVerzeichnis, type FeldFehler } from '@/utils/schuelerAbgleich'

/** Formatregel des SVWS-Webclients; der Server selbst prüft nur die Länge */
const TELEFONNUMMER_MUSTER = /^[+]?\d[-\d/() ]*\d$/

/** Vergleichsform: Trennzeichen spielen beim Erkennen derselben Nummer keine Rolle */
export const vergleichsnummer = (nummer: string | null | undefined) => (nummer ?? '').replace(/[^\d+]/g, '')

/**
 * Prüft eine Zeile gegen den Telefonarten-Katalog. Setzt row._neueArt. Eine zum Anlegen freigegebene
 * Telefonart steht als „neueTelefonart“ in den Daten, weil ihre ID erst beim Senden entsteht.
 */
export function pruefeTelefon(
  row: SchuelerTelefonImportRow,
  katalog: KatalogVerzeichnis,
): { daten: ImportDaten; fehler: FeldFehler[] } {
  const daten: ImportDaten = {}
  const fehler: FeldFehler[] = []

  const nummer = row.telefonnummer.trim()
  if (!nummer) fehler.push({ feld: 'telefonnummer', text: 'Telefonnummer fehlt' })
  else if (nummer.length > TELEFONNUMMER_MAX_LAENGE) {
    fehler.push({ feld: 'telefonnummer', text: `Telefonnummer ist länger als ${TELEFONNUMMER_MAX_LAENGE} Zeichen` })
  } else if (!TELEFONNUMMER_MUSTER.test(nummer)) {
    fehler.push({ feld: 'telefonnummer', text: 'Telefonnummer: erlaubt sind Ziffern, führendes +, Leerzeichen, - / ( )' })
  } else daten.telefonnummer = nummer

  row._neueArt = null
  const name = row.telefonart.trim()
  const rawId = row.telefonartId.trim()
  if (!name && !rawId) {
    fehler.push({ feld: 'telefonart', text: 'Telefonart fehlt' })
  } else if (!rawId && !katalog.nachName.has(norm(name))) {
    // Neu ist nur ein unbekannter Name; eine unbekannte ID bleibt ein Fehler
    const schluessel = norm(name)
    row._neueArt = schluessel
    const wahl = row._entscheidung?.schluessel === schluessel ? row._entscheidung.wahl : null
    if (wahl?.typ === 'zuordnen' && katalog.nachId.has(wahl.id)) daten.idTelefonArt = wahl.id
    else if (wahl?.typ === 'anlegen') daten.neueTelefonart = schluessel
    else fehler.push({ feld: 'telefonart', text: `Neue Telefonart „${name}" – bitte über „Prüfen“ entscheiden` })
  } else {
    const treffer = resolveKatalogEintrag(katalog, rawId, name, 'Telefonart', { id: 'telefonartId', name: 'telefonart' })
    if ('id' in treffer) daten.idTelefonArt = treffer.id
    else fehler.push(treffer)
  }

  const bemerkung = row.bemerkung.trim()
  if (bemerkung.length > TELEFON_BEMERKUNG_MAX_LAENGE) {
    fehler.push({ feld: 'bemerkung', text: `Bemerkung ist länger als ${TELEFON_BEMERKUNG_MAX_LAENGE} Zeichen` })
  } else if (bemerkung) daten.bemerkung = bemerkung

  for (const text of jaNeinFehler([[row.gesperrt, 'Gesperrt']])) fehler.push({ feld: 'gesperrt', text })
  const gesperrt = parseJaNein(row.gesperrt)
  if (gesperrt !== null) daten.istGesperrt = gesperrt

  const sortierung = row.sortierung.trim()
  if (sortierung) {
    if (/^\d{1,9}$/.test(sortierung)) daten.sortierung = Number(sortierung)
    else fehler.push({ feld: 'sortierung', text: `Sortierung „${sortierung}“ ist keine Zahl` })
  }

  return { daten, fehler }
}
