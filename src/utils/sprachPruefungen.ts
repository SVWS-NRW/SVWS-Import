/** Fachliche Prüfung der Sprachzeilen und Aufbau der Daten für den SVWS-Server. Leere Zellen werden nicht gesendet. */
import type { SprachbelegungImportRow, SprachpruefungImportRow, SprachKataloge, SprachEintrag, SprachPatch } from '@/models/SchuelerSprache'
import { parseJaNein, parseGanzzahl } from '@/models/SchuelerLernabschnitt'
import { norm, type FeldFehler } from '@/utils/schuelerAbgleich'

export interface SprachErgebnis {
  daten: SprachPatch
  fehler: FeldFehler[]
}

/** Kürzel hat Vorrang; sonst Sprachname innerhalb der passenden Art */
function findeSprache(wert: string, art: SprachEintrag['art'], kataloge: SprachKataloge): SprachEintrag | undefined {
  return kataloge.sprachen.get(wert.trim().toUpperCase())
    ?? [...kataloge.sprachen.values()].find(s => s.art === art && norm(s.name) === norm(wert))
}

/** „5“ → „05“; Rückgabe null, wenn der Jahrgang im Schuljahr nicht gültig ist */
function jahrgangKuerzel(wert: string, kataloge: SprachKataloge): string | null {
  const v = wert.trim().toUpperCase()
  const kuerzel = /^\d$/.test(v) ? `0${v}` : v
  return kataloge.jahrgaenge.has(kuerzel) ? kuerzel : null
}

function werkzeuge(kataloge: SprachKataloge) {
  const daten: SprachPatch = {}
  const fehler: FeldFehler[] = []
  const melde = (feld: string, text: string) => fehler.push({ feld, text })
  return {
    daten,
    fehler,
    melde,
    jaNein(wert: string, feld: string, label: string, attr: string): boolean {
      if (!wert.trim()) return false
      const v = parseJaNein(wert)
      if (v === null) melde(feld, `${label}: „${wert}" ist kein J/N-Wert`)
      else daten[attr] = v
      return v === true
    },
    zahl(wert: string, min: number, max: number, feld: string, label: string, attr: string): void {
      if (!wert.trim()) return
      const v = parseGanzzahl(wert)
      if (v === null || v < min || v > max) melde(feld, `${label}: „${wert}" muss zwischen ${min} und ${max} liegen`)
      else daten[attr] = v
    },
    jahrgang(wert: string, feld: string, label: string, attr: string): void {
      if (!wert.trim()) return
      const k = jahrgangKuerzel(wert, kataloge)
      if (k === null) melde(feld, `${label}: „${wert}" ist kein gültiger Jahrgang`)
      else daten[attr] = k
    },
    referenzniveau(wert: string): void {
      if (!wert.trim()) return
      const schluessel = kataloge.referenzniveaus.get(wert.trim().toUpperCase())
      if (!schluessel) melde('referenzniveau', `Referenzniveau „${wert}" unbekannt`)
      else daten.referenzniveau = schluessel
    },
  }
}

export function pruefeBelegung(row: SprachbelegungImportRow, kataloge: SprachKataloge): SprachErgebnis {
  const w = werkzeuge(kataloge)
  let kuerzel = ''
  if (row.sprache.trim()) {
    const sprache = findeSprache(row.sprache, 'regulaer', kataloge)
    if (!sprache) {
      w.melde('sprache', `Sprache „${row.sprache}" ist kein gültiges Sprachkürzel`)
    } else if (sprache.art === 'herkunft') {
      w.melde('sprache', `„${row.sprache}" ist eine Herkunftssprache und gehört zu den Sprachprüfungen`)
    } else if (sprache.art === 'ausserhalb') {
      w.melde('sprache', `„${row.sprache}" (${sprache.name}) gehört nicht zur Sprachenfolge`)
    } else {
      kuerzel = sprache.kuerzel
      w.daten.sprache = kuerzel
    }
  }

  w.zahl(row.reihenfolge, 0, 9, 'reihenfolge', 'Reihenfolge', 'reihenfolge')
  w.jahrgang(row.jahrgangVon, 'jahrgangVon', 'Jahrgang von', 'belegungVonJahrgang')
  w.zahl(row.abschnittVon, 1, 2, 'abschnittVon', 'Abschnitt von', 'belegungVonAbschnitt')
  w.jahrgang(row.jahrgangBis, 'jahrgangBis', 'Jahrgang bis', 'belegungBisJahrgang')
  w.zahl(row.abschnittBis, 1, 2, 'abschnittBis', 'Abschnitt bis', 'belegungBisAbschnitt')
  const d = w.daten
  if (d.belegungVonJahrgang && d.belegungVonJahrgang === d.belegungBisJahrgang && d.belegungVonAbschnitt === 2 && d.belegungBisAbschnitt === 1) {
    w.melde('abschnittBis', 'Die Belegung endet vor ihrem Beginn')
  }
  w.referenzniveau(row.referenzniveau)

  // Latinum, Graecum und Hebraicum gehören jeweils zu genau einer Sprache
  const abschluss = (wert: string, feld: string, label: string, attr: string, sprache: string) => {
    if (w.jaNein(wert, feld, label, attr) && kuerzel && kuerzel !== sprache) {
      w.melde(feld, `${label} ist nur bei der Sprache ${sprache} möglich`)
    }
  }
  abschluss(row.kleinesLatinum, 'kleinesLatinum', 'Kleines Latinum', 'hatKleinesLatinum', 'L')
  abschluss(row.latinum, 'latinum', 'Latinum', 'hatLatinum', 'L')
  abschluss(row.graecum, 'graecum', 'Graecum', 'hatGraecum', 'G')
  abschluss(row.hebraicum, 'hebraicum', 'Hebraicum', 'hatHebraicum', 'H')
  if (d.hatKleinesLatinum === true && d.hatLatinum === true) w.melde('latinum', 'Latinum und Kleines Latinum schließen sich aus')
  w.jaNein(row.nachweis, 'nachweis', 'Nachweis', 'istNachweis')

  return { daten: w.daten, fehler: w.fehler }
}

/** true = HSU, false = Feststellungsprüfung, null = unbekannt */
export function parsePruefungsart(wert: string): boolean | null {
  const v = norm(wert).replace(/[\s._-]/g, '')
  if (['hsu', 'herkunftssprachlich', 'herkunftssprachlicherunterricht'].includes(v)) return true
  if (['fsp', 'feststellungsprüfung', 'feststellungspruefung', 'feststellung'].includes(v)) return false
  return null
}

export function pruefePruefung(row: SprachpruefungImportRow, kataloge: SprachKataloge): SprachErgebnis {
  const w = werkzeuge(kataloge)
  if (row.sprache.trim()) {
    // Für beide Prüfungsarten bietet der SVWS-Webclient nur die Herkunftssprachen an
    const sprache = findeSprache(row.sprache, 'herkunft', kataloge)
    if (sprache?.art === 'herkunft') w.daten.sprache = sprache.kuerzel
    else w.melde('sprache', `„${row.sprache}" ist keine Herkunftssprache (z. B. TM für Türkisch)`)
  }

  const hsu = parsePruefungsart(row.pruefungsart)
  if (hsu === null) {
    w.melde('pruefungsart', row.pruefungsart.trim() ? `Prüfungsart „${row.pruefungsart}" unbekannt (HSU oder FSP)` : 'Prüfungsart fehlt (HSU oder FSP)')
  } else {
    w.daten.istHSUPruefung = hsu
    w.daten.istFeststellungspruefung = !hsu
  }

  w.jahrgang(row.jahrgang, 'jahrgang', 'Jahrgang', 'jahrgang')
  if (row.pruefungsdatum.trim()) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(row.pruefungsdatum.trim())) w.daten.pruefungsdatum = row.pruefungsdatum.trim()
    else w.melde('pruefungsdatum', `Prüfungsdatum „${row.pruefungsdatum}" ist kein gültiges Datum`)
  }
  if (row.anspruchsniveau.trim()) {
    const id = kataloge.pruefungsniveaus.get(row.anspruchsniveau.trim().toUpperCase())
    if (id === undefined) w.melde('anspruchsniveau', `Anspruchsniveau „${row.anspruchsniveau}" unbekannt`)
    else w.daten.anspruchsniveauId = id
  }
  w.zahl(row.note, 1, 6, 'note', 'Note', 'note')
  w.referenzniveau(row.referenzniveau)
  if (row.zeugnisbezeichnung.trim()) {
    if (row.zeugnisbezeichnung.trim().length > 255) w.melde('zeugnisbezeichnung', 'Zeugnisbezeichnung: höchstens 255 Zeichen')
    else w.daten.zeugnisbezeichnung = row.zeugnisbezeichnung.trim()
  }

  for (const [feld, label, attr] of [
    ['ersetztErste', 'Ersetzt 1. Fremdsprache', 'kannErstePflichtfremdspracheErsetzen'],
    ['ersetztZweite', 'Ersetzt 2. Fremdsprache', 'kannZweitePflichtfremdspracheErsetzen'],
    ['ersetztWahlpflicht', 'Ersetzt Wahlpflicht-Fremdsprache', 'kannWahlpflichtfremdspracheErsetzen'],
  ] as const) {
    if (w.jaNein(row[feld], feld, label, attr) && hsu === true) {
      w.melde(feld, `${label} ist nur bei einer Feststellungsprüfung möglich`)
    }
  }
  w.jaNein(row.fortgefuehrt, 'fortgefuehrt', 'Als fortgeführte Sprache', 'kannBelegungAlsFortgefuehrteSpracheErlauben')

  return { daten: w.daten, fehler: w.fehler }
}
