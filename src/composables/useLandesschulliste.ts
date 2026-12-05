import {
  KATALOG_DEFINITIONEN,
  ergaenzeAusLandesliste,
  landesschulWerte,
  type KatalogImportRow,
  type LandesschulEintrag,
} from '@/models/WeitereKataloge'
import { useKatalogKontextStore, useLandesschullisteStore } from '@/stores/weitereKataloge'
import { toAppError } from '@/services/errorService'
import { generateId } from '@/utils/idHelper'

/** Übernahme von Schulen aus der Landesschulliste in den Reiter „Schulen“ */
export function useLandesschulliste() {
  const landesliste = useLandesschullisteStore()
  const kontextStore = useKatalogKontextStore()

  /** Neue Importzeile mit allen Spalten des Reiters, gefüllt aus der Landesschulliste */
  function zeileAusLandesliste(sk: LandesschulEintrag): KatalogImportRow {
    const leer = Object.fromEntries(KATALOG_DEFINITIONEN.schulen.spalten.map(s => [s.feld, '']))
    return {
      _id: generateId(),
      _valid: false,
      _errors: [],
      _sent: false,
      _vorhanden: false,
      werte: { ...leer, ...landesschulWerte(sk, kontextStore.kontext) },
    }
  }

  /** Füllt leere Felder der Zeilen einer Datei anhand der Schulnummer aus der Landesschulliste */
  async function zeilenErgaenzen(rows: KatalogImportRow[]): Promise<{ rows: KatalogImportRow[]; meldung: string; warnung?: boolean }> {
    try {
      await Promise.all([landesliste.laden(), kontextStore.laden()])
    } catch (e) {
      return {
        rows,
        meldung: `Die Landesschulliste ist nicht verfügbar, leere Angaben wurden nicht ergänzt: ${toAppError(e).messageUser}`,
        warnung: true,
      }
    }
    let ergaenzt = 0
    const neu = rows.map(row => {
      const sk = landesliste.nachSchulnummer.get((row.werte.schulnummer ?? '').trim())
      const werte = sk ? ergaenzeAusLandesliste(row.werte, sk, kontextStore.kontext) : null
      if (!werte) return row
      ergaenzt++
      return { ...row, werte }
    })
    return {
      rows: neu,
      meldung: ergaenzt > 0 ? `${ergaenzt} von ${rows.length} Schulen mit Angaben aus der Landesschulliste ergänzt` : '',
    }
  }

  return { zeileAusLandesliste, zeilenErgaenzen }
}
