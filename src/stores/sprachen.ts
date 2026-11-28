/** Import der Sprachenfolge und der Sprachprüfungen */
import { acceptHMRUpdate } from 'pinia'
import {
  fetchSprachbelegungen,
  createSprachbelegung,
  patchSprachbelegung,
  fetchSprachpruefungen,
  createSprachpruefung,
  patchSprachpruefung,
} from '@/services/svwsService'
import { fetchSprachKataloge } from '@/services/katalogService'
import type { SprachZeileBasis, SprachbelegungImportRow, SprachpruefungImportRow, SprachKataloge } from '@/models/SchuelerSprache'
import { useSchuleStore } from '@/stores/schule'
import { defineEintragStore } from '@/stores/eintragImport'
import { pruefeBelegung, pruefePruefung, type SprachErgebnis } from '@/utils/sprachPruefungen'

async function ladeSprachKataloge(): Promise<SprachKataloge> {
  const schuleStore = useSchuleStore()
  await schuleStore.fetch()
  // Der SVWS-Server prüft die Kataloge im Schuljahr des Schülers; geladen werden die aktuellen Schüler
  const abschnitt = schuleStore.aktuellerAbschnittId === null
    ? undefined
    : schuleStore.abschnittForId(schuleStore.aktuellerAbschnittId)
  if (!abschnitt) throw new Error('Das aktuelle Schuljahr konnte nicht bestimmt werden')
  return fetchSprachKataloge(abschnitt.schuljahr)
}

function mitPflichtSprache<R extends SprachZeileBasis>(pruefe: (row: R, kataloge: SprachKataloge) => SprachErgebnis) {
  return (row: R, kataloge: SprachKataloge): SprachErgebnis => {
    const ergebnis = pruefe(row, kataloge)
    if (!row.sprache.trim()) ergebnis.fehler.unshift({ feld: 'sprache', text: 'Sprache fehlt' })
    return ergebnis
  }
}

const doppelt = { feld: 'sprache', text: 'Doppelte Zeile für Schüler und Sprache' }

export const useSprachbelegungenStore = defineEintragStore<'sprachbelegungen', SprachbelegungImportRow, SprachKataloge>('sprachbelegungen', {
  ladeKataloge: ladeSprachKataloge,
  pruefe: mitPflichtSprache(pruefeBelegung),
  schluessel: (daten) => daten.sprache ? String(daten.sprache) : null,
  doppelt,
  mehrdeutig: 'Mehrere Belegungen dieser Sprache beim Schüler – bitte im SVWS-Client ändern',
  suche: async (idSchueler, daten) => {
    const treffer = (await fetchSprachbelegungen(idSchueler)).find(b => b.sprache === daten.sprache)
    return treffer
      ? { art: 'einer', ueberschreibe: (d) => patchSprachbelegung(idSchueler, treffer.sprache, d) }
      : { art: 'keiner' }
  },
  legeAn: createSprachbelegung,
})

export const useSprachpruefungenStore = defineEintragStore<'sprachpruefungen', SprachpruefungImportRow, SprachKataloge>('sprachpruefungen', {
  ladeKataloge: ladeSprachKataloge,
  pruefe: mitPflichtSprache(pruefePruefung),
  schluessel: (daten) => daten.sprache ? `${daten.sprache}|${daten.istHSUPruefung}|${daten.jahrgang ?? ''}` : null,
  doppelt,
  mehrdeutig: 'Mehrere passende Einträge beim Schüler – zum Überschreiben den Jahrgang angeben oder im SVWS-Client ändern',
  // Gleich ist eine Prüfung mit derselben Sprache und Prüfungsart; bei mehreren entscheidet der Jahrgang
  suche: async (idSchueler, daten) => {
    let treffer = (await fetchSprachpruefungen(idSchueler))
      .filter(p => p.sprache === daten.sprache && !!p.istHSUPruefung === daten.istHSUPruefung)
    if (daten.jahrgang) {
      // Prüfungen aus anderen Jahrgängen sind eigene Prüfungen; ohne Jahrgang gespeicherte bleiben Kandidaten
      treffer = treffer.filter(p => !p.jahrgang || p.jahrgang === daten.jahrgang)
    }
    if (treffer.length === 0) return { art: 'keiner' }
    if (treffer.length > 1) return { art: 'mehrdeutig' }
    return { art: 'einer', ueberschreibe: (d) => patchSprachpruefung(idSchueler, treffer[0].id, d) }
  },
  legeAn: createSprachpruefung,
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSprachbelegungenStore, import.meta.hot))
  import.meta.hot.accept(acceptHMRUpdate(useSprachpruefungenStore, import.meta.hot))
}
