import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  SCHUL_FELDER,
  aktuellerWert,
  adresseAusLandesliste,
  gibtEsFeld,
  pruefeSchulFeld,
  type SchulFeld,
  type SchulFeldGruppe,
  type SchulFeldPruefung,
  type SchulMerkmalKataloge,
} from '@/models/SchulStammdatenImport'
import { fetchSchuleStammdaten, patchSchuleStammdaten } from '@/services/svwsService'
import { fetchSchulMerkmalKataloge } from '@/services/katalogService'
import { toAppError } from '@/services/errorService'
import { useLandesschullisteStore } from './weitereKataloge'
import { useSchuleStore } from './schule'

export interface SchulFeldZeile extends SchulFeldPruefung {
  feld: SchulFeld
  /** Wert in SVWS als Text */
  aktuell: string
  /** Neuer Wert aus Datei, Landesschulliste oder Eingabe; undefined = keine Änderung vorgesehen */
  neu?: string
}

export const useSchuleStammdatenImportStore = defineStore('schuleStammdatenImport', () => {
  const stammdaten = ref<Record<string, unknown> | null>(null)
  const kataloge = ref<SchulMerkmalKataloge>({})
  /** Vorgesehene neue Werte je Feld */
  const neu = ref<Record<string, string>>({})
  const laden = ref(false)
  const senden = ref(false)

  const schulform = computed(() => (typeof stammdaten.value?.schulform === 'string' ? stammdaten.value.schulform : null))
  const schulnummer = computed(() => String(stammdaten.value?.schulNr ?? ''))

  /** Felder, die es an der Schulform gibt */
  function felder(gruppe: SchulFeldGruppe): SchulFeld[] {
    return SCHUL_FELDER.filter(f => f.gruppe === gruppe && gibtEsFeld(f, schulform.value))
  }

  function zeilen(gruppe: SchulFeldGruppe): SchulFeldZeile[] {
    const s = stammdaten.value
    if (!s) return []
    return felder(gruppe).map(f => {
      const wert = neu.value[f.feld]
      const basis = { feld: f, aktuell: aktuellerWert(f, s, kataloge.value), neu: wert }
      return wert === undefined ? { ...basis, aenderung: false } : { ...basis, ...pruefeSchulFeld(f, wert, s, kataloge.value, schulform.value) }
    })
  }

  function anzahlAenderungen(gruppe: SchulFeldGruppe): number {
    return zeilen(gruppe).filter(z => z.aenderung && !z.fehler).length
  }

  function anzahlFehler(gruppe: SchulFeldGruppe): number {
    return zeilen(gruppe).filter(z => z.fehler).length
  }

  function setzeWert(feld: string, wert: string | undefined): void {
    const kopie = { ...neu.value }
    if (wert === undefined) delete kopie[feld]
    else kopie[feld] = wert
    neu.value = kopie
  }

  function verwerfen(gruppe: SchulFeldGruppe): void {
    const kopie = { ...neu.value }
    for (const f of SCHUL_FELDER) if (f.gruppe === gruppe) delete kopie[f.feld]
    neu.value = kopie
  }

  /**
   * Übernimmt Werte aus einer Datei. Felder, die es an der Schulform nicht gibt, werden nicht
   * übernommen, sondern zurückgegeben.
   */
  function uebernimmWerte(werte: Record<string, string>): { uebernommen: number; nichtAnSchulform: string[] } {
    const kopie = { ...neu.value }
    const nichtAnSchulform: string[] = []
    let uebernommen = 0
    for (const [feld, wert] of Object.entries(werte)) {
      const f = SCHUL_FELDER.find(x => x.feld === feld)
      if (!f) continue
      if (!gibtEsFeld(f, schulform.value)) {
        nichtAnSchulform.push(f.titel)
        continue
      }
      kopie[feld] = wert
      uebernommen++
    }
    neu.value = kopie
    return { uebernommen, nichtAnSchulform }
  }

  /** Setzt die Adressdaten der Schule aus der Landesschulliste; leere Angaben dort ändern nichts */
  async function adresseAusLandesschulliste(): Promise<{ uebernommen: number; error?: string }> {
    const landesliste = useLandesschullisteStore()
    try {
      await landesliste.laden()
    } catch (e) {
      return { uebernommen: 0, error: `Die Landesschulliste konnte nicht geladen werden: ${toAppError(e).messageUser}` }
    }
    const sk = landesliste.nachSchulnummer.get(schulnummer.value)
    if (!sk) return { uebernommen: 0, error: `Die Schulnummer ${schulnummer.value} steht nicht in der Landesschulliste` }
    const werte = Object.fromEntries(Object.entries(adresseAusLandesliste(sk)).filter(([, w]) => w))
    return uebernimmWerte(werte)
  }

  async function ladeAktuell(): Promise<{ error?: string }> {
    laden.value = true
    try {
      const schule = useSchuleStore()
      if (!schule.loaded) await schule.fetch()
      const schuljahr = schule.abschnittForId(schule.aktuellerAbschnittId ?? -1)?.schuljahr
      if (schuljahr === undefined) throw new Error('Der aktuelle Schuljahresabschnitt der Schule ist nicht bekannt')
      const [daten, kat] = await Promise.all([fetchSchuleStammdaten(), fetchSchulMerkmalKataloge(schuljahr)])
      stammdaten.value = daten
      kataloge.value = kat
      return {}
    } catch (e) {
      return { error: `Die Stammdaten der Schule konnten nicht geladen werden: ${toAppError(e).messageUser}` }
    } finally {
      laden.value = false
    }
  }

  /** Sendet die fehlerfreien Änderungen eines Reiters als einen Patch und lädt danach neu */
  async function sende(gruppe: SchulFeldGruppe): Promise<{ gesendet: number; error?: string }> {
    const aenderungen = zeilen(gruppe).filter(z => z.aenderung && !z.fehler)
    if (aenderungen.length === 0) return { gesendet: 0 }
    senden.value = true
    try {
      const patch = Object.fromEntries(aenderungen.map(z => [z.feld.feld, z.apiWert]))
      const ergebnis = await patchSchuleStammdaten(patch)
      if (!ergebnis.success) return { gesendet: 0, error: ergebnis.error }
      const kopie = { ...neu.value }
      for (const z of aenderungen) delete kopie[z.feld.feld]
      neu.value = kopie
      const geladen = await ladeAktuell()
      return { gesendet: aenderungen.length, error: geladen.error }
    } finally {
      senden.value = false
    }
  }

  return {
    stammdaten,
    kataloge,
    neu,
    laden,
    senden,
    schulform,
    schulnummer,
    felder,
    zeilen,
    anzahlAenderungen,
    anzahlFehler,
    setzeWert,
    verwerfen,
    uebernimmWerte,
    adresseAusLandesschulliste,
    ladeAktuell,
    sende,
  }
})
