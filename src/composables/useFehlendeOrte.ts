import { ref, computed, watch, type Ref } from 'vue'
import type { FehlenderOrtEntscheidung, OrtDetails } from '@/models/Orte'
import { fetchOrteDetails, createOrt } from '@/services/svwsService'
import { toAppError } from '@/services/errorService'
import {
  ermittleFehlendeOrte,
  ortSchluesselDerZeile,
  zaehleUnvollstaendigeOrte,
  type ZeileMitOrt,
} from '@/utils/fehlendeOrte'

export interface FehlendeOrteErgebnis {
  angelegt: number
  ersetzt: number
  /** Fehlermeldungen je Ort, der nicht angelegt werden konnte */
  fehler: string[]
}

/**
 * Prüft die Wohnorte eines Personenimports gegen den Ortskatalog, sobald Zeilen geladen sind.
 * Fehlende Orte können angelegt oder durch einen vorhandenen Katalogeintrag ersetzt werden.
 *
 * @param zeilen         die Zeilen des Imports
 * @param ersetzeOrt     setzt PLZ und Ort in einer Zeile (über den Store, damit neu geprüft wird)
 * @param nachAnlegen    wird aufgerufen, wenn Orte angelegt wurden, z. B. damit ein Store seinen Ortskatalog neu lädt
 */
export function useFehlendeOrte<T extends ZeileMitOrt & { _id: string }>(
  zeilen: Ref<T[]>,
  ersetzeOrt: (id: string, plz: string, ort: string) => void,
  nachAnlegen?: () => Promise<void> | void,
) {
  const katalog = ref<OrtDetails[] | null>(null)
  const laedt = ref(false)
  const ladeFehler = ref('')
  const wirdAngewendet = ref(false)

  async function laden(): Promise<void> {
    laedt.value = true
    ladeFehler.value = ''
    try {
      katalog.value = await fetchOrteDetails()
    } catch (e) {
      ladeFehler.value = `Ortskatalog konnte nicht geprüft werden: ${toAppError(e).messageUser}`
    } finally {
      laedt.value = false
    }
  }

  // Katalog holen, sobald Zeilen da sind, auch beim Zurückkehren auf die Seite.
  // Nach jedem Laden einer Datei ruft die View laden() erneut auf, damit inzwischen angelegte Orte zählen.
  watch(() => zeilen.value.length > 0, (hatZeilen) => {
    if (hatZeilen) laden()
  }, { immediate: true })

  const fehlende = computed(() => katalog.value ? ermittleFehlendeOrte(zeilen.value, katalog.value) : [])
  const fehlendeSchluessel = computed(() => new Set(fehlende.value.map(f => f.schluessel)))
  const zeilenMitFehlendemOrt = computed(() => fehlende.value.reduce((n, f) => n + f.anzahl, 0))
  const unvollstaendig = computed(() => zaehleUnvollstaendigeOrte(zeilen.value))

  /** Für die Zellmarkierung: PLZ und Ort der Zeile stehen nicht im Katalog oder sind unvollständig */
  function ortFehlt(zeile: ZeileMitOrt | undefined): boolean {
    if (!zeile || zeile._sent || !katalog.value) return false
    const schluessel = ortSchluesselDerZeile(zeile)
    if (schluessel) return fehlendeSchluessel.value.has(schluessel)
    return !zeile.plz.trim() !== !zeile.ort.trim()
  }

  async function anwenden(entscheidungen: Map<string, FehlenderOrtEntscheidung>): Promise<FehlendeOrteErgebnis> {
    const ergebnis: FehlendeOrteErgebnis = { angelegt: 0, ersetzt: 0, fehler: [] }
    wirdAngewendet.value = true
    try {
      for (const f of fehlende.value) {
        const e = entscheidungen.get(f.schluessel)
        if (e?.typ === 'anlegen') {
          const result = await createOrt({ plz: f.plz, ort: f.ort, kreis: e.kreis })
          if (result.success) ergebnis.angelegt++
          else ergebnis.fehler.push(`${f.plz} ${f.ort}: ${result.error ?? 'Unbekannter Fehler'}`)
        } else if (e?.typ === 'ersetzen' && e.ort.plz && e.ort.ortsname) {
          for (const z of zeilen.value) {
            if (!z._sent && ortSchluesselDerZeile(z) === f.schluessel) {
              ersetzeOrt(z._id, e.ort.plz.trim(), e.ort.ortsname.trim())
              ergebnis.ersetzt++
            }
          }
        }
      }
    } finally {
      await laden()
      if (ergebnis.angelegt > 0 && nachAnlegen) {
        try {
          await nachAnlegen()
        } catch (e) {
          ergebnis.fehler.push(`Ortskatalog konnte nicht neu geladen werden: ${toAppError(e).messageUser}`)
        }
      }
      wirdAngewendet.value = false
    }
    return ergebnis
  }

  return {
    katalog,
    laedt,
    ladeFehler,
    wirdAngewendet,
    fehlende,
    zeilenMitFehlendemOrt,
    unvollstaendig,
    laden,
    ortFehlt,
    anwenden,
  }
}
