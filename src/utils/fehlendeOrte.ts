import { ortSchluessel, type FehlenderOrt, type OrtDetails } from '@/models/Orte'
import type { OrtKatalogEintrag } from '@/models/ImportSchema'

/** Zeile eines Personenimports mit Wohnadresse */
export interface ZeileMitOrt {
  plz: string
  ort: string
  _sent: boolean
}

const MAX_VORSCHLAEGE = 20

/** Ortsname ohne Unterschiede in Schreibweise: Umlaute, ß, Groß-/Kleinschreibung, Leer- und Satzzeichen */
export function ortsnameVergleichbar(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

export function fehlerOrtAnlegen(plz: string, ort: string): string | undefined {
  if (/\s/.test(plz)) return 'PLZ enthält Leerzeichen'
  if (plz.length > 10) return 'PLZ ist länger als 10 Zeichen'
  if (ort.length > 50) return 'Ortsname ist länger als 50 Zeichen'
  return undefined
}

/** Schlüssel der Zeile, falls PLZ und Ort angegeben sind, sonst null */
export function ortSchluesselDerZeile(zeile: ZeileMitOrt): string | null {
  const plz = zeile.plz.trim()
  const ort = zeile.ort.trim()
  return plz && ort ? ortSchluessel(plz, ort) : null
}

/**
 * Sammelt die Kombinationen aus PLZ und Ort, die nicht im Ortskatalog stehen.
 * Gesendete Zeilen und Zeilen ohne vollständige Angabe werden nicht berücksichtigt.
 */
export function ermittleFehlendeOrte(zeilen: ZeileMitOrt[], katalog: OrtDetails[]): FehlenderOrt[] {
  const vorhanden = new Set<string>()
  const jePlz = new Map<string, OrtDetails[]>()
  const jeName = new Map<string, OrtDetails[]>()
  for (const o of katalog) {
    if (!o.plz || !o.ortsname) continue
    vorhanden.add(ortSchluessel(o.plz, o.ortsname))
    const plz = o.plz.trim()
    jePlz.set(plz, [...(jePlz.get(plz) ?? []), o])
    const name = ortsnameVergleichbar(o.ortsname)
    jeName.set(name, [...(jeName.get(name) ?? []), o])
  }

  const fehlende = new Map<string, FehlenderOrt>()
  for (const zeile of zeilen) {
    if (zeile._sent) continue
    const schluessel = ortSchluesselDerZeile(zeile)
    if (!schluessel || vorhanden.has(schluessel)) continue
    const bekannt = fehlende.get(schluessel)
    if (bekannt) {
      bekannt.anzahl++
      continue
    }
    const plz = zeile.plz.trim()
    const ort = zeile.ort.trim()
    const gleichePlz = jePlz.get(plz) ?? []
    const name = ortsnameVergleichbar(ort)
    const gleicherNameJePlz = gleichePlz.find(o => ortsnameVergleichbar(o.ortsname ?? '') === name)
    // Gleiche PLZ zuerst, danach gleich geschriebene Orte mit anderer PLZ
    const vorschlaege = [...gleichePlz, ...(jeName.get(name) ?? []).filter(o => !gleichePlz.includes(o))]
      .slice(0, MAX_VORSCHLAEGE)
    fehlende.set(schluessel, {
      schluessel,
      plz,
      ort,
      anzahl: 1,
      vorschlaege,
      gleicherName: gleicherNameJePlz,
      kreisVorschlag: gleichePlz.find(o => o.kreis?.trim())?.kreis?.trim() ?? '',
      nichtAnlegbar: fehlerOrtAnlegen(plz, ort),
    })
  }
  return [...fehlende.values()].sort((a, b) => a.plz.localeCompare(b.plz) || a.ort.localeCompare(b.ort))
}

/** Anzahl der ungesendeten Zeilen, in denen nur PLZ oder nur Ort angegeben ist */
export function zaehleUnvollstaendigeOrte(zeilen: ZeileMitOrt[]): number {
  return zeilen.filter(z => !z._sent && !z.plz.trim() !== !z.ort.trim()).length
}

/** Ortskatalog im Format der Import-Kataloge: "PLZ|ortsname" (lowercase) → Eintrag */
export function orteAlsKatalogMap(orte: OrtDetails[]): Map<string, OrtKatalogEintrag> {
  const map = new Map<string, OrtKatalogEintrag>()
  for (const o of orte) {
    if (o.plz && o.ortsname) map.set(ortSchluessel(o.plz, o.ortsname), { id: o.id, plz: o.plz, ortsname: o.ortsname })
  }
  return map
}
