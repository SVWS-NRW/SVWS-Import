export interface SprachSpalte {
  /** Feldname der Importzeile */
  feld: string
  titel: string
  breite: number
  /** Auch anzeigen, wenn keine Zeile einen Wert hat */
  immer?: boolean
}

export const BELEGUNG_SPALTEN: SprachSpalte[] = [
  { feld: 'sprache', titel: 'Sprache', breite: 130, immer: true },
  { feld: 'reihenfolge', titel: 'Reihenfolge', breite: 120, immer: true },
  { feld: 'jahrgangVon', titel: 'Jahrgang von', breite: 130, immer: true },
  { feld: 'abschnittVon', titel: 'Abschnitt von', breite: 130, immer: true },
  { feld: 'jahrgangBis', titel: 'Jahrgang bis', breite: 130 },
  { feld: 'abschnittBis', titel: 'Abschnitt bis', breite: 130 },
  { feld: 'referenzniveau', titel: 'Referenzniveau', breite: 140 },
  { feld: 'kleinesLatinum', titel: 'Kleines Latinum', breite: 140 },
  { feld: 'latinum', titel: 'Latinum', breite: 110 },
  { feld: 'graecum', titel: 'Graecum', breite: 110 },
  { feld: 'hebraicum', titel: 'Hebraicum', breite: 120 },
  { feld: 'nachweis', titel: 'Nachweis', breite: 110 },
]

export const PRUEFUNG_SPALTEN: SprachSpalte[] = [
  { feld: 'sprache', titel: 'Sprache', breite: 130, immer: true },
  { feld: 'pruefungsart', titel: 'Prüfungsart', breite: 130, immer: true },
  { feld: 'jahrgang', titel: 'Jahrgang', breite: 110, immer: true },
  { feld: 'pruefungsdatum', titel: 'Prüfungsdatum', breite: 140, immer: true },
  { feld: 'anspruchsniveau', titel: 'Anspruchsniveau', breite: 150 },
  { feld: 'note', titel: 'Note', breite: 90 },
  { feld: 'referenzniveau', titel: 'Referenzniveau', breite: 140 },
  { feld: 'zeugnisbezeichnung', titel: 'Zeugnisbezeichnung', breite: 200 },
  { feld: 'ersetztErste', titel: 'Ersetzt 1. FS', breite: 130 },
  { feld: 'ersetztZweite', titel: 'Ersetzt 2. FS', breite: 130 },
  { feld: 'ersetztWahlpflicht', titel: 'Ersetzt Wahlpflicht-FS', breite: 180 },
  { feld: 'fortgefuehrt', titel: 'Als fortgeführte Sprache', breite: 190 },
]
