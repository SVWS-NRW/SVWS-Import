/** Spalten und Store-Schnittstelle der Tabelle EintragImportTable */
import type { SchuelerImportZeile } from '@/models/SchuelerImportZeile'
import type { DuplikatImportModus, EintragUploadErgebnis } from '@/stores/eintragImport'

export interface ImportSpalte {
  /** Feldname der Importzeile */
  feld: string
  titel: string
  breite: number
  /** Auch anzeigen, wenn keine Zeile einen Wert hat */
  immer?: boolean
  nurAnzeige?: boolean
  /** Ganzen Text als Tooltip anzeigen */
  langtext?: boolean
}

export interface EintragStore {
  rows: SchuelerImportZeile[]
  totalCount: number
  validCount: number
  errorCount: number
  sentCount: number
  uploading: boolean
  uploadProgress: number
  uploadTotal: number
  lookupLoaded: boolean
  lookupLoading: boolean
  setRows: (rows: never[]) => Promise<void>
  updateRow: (id: string, changes: Record<string, string>) => Promise<void>
  deleteRow: (id: string) => void
  clear: () => void
  resolveAndValidate: () => void
  loadLookup: (force?: boolean) => Promise<{ error?: string }>
  uploadAll: (selectedIds: Set<string> | undefined, modus: DuplikatImportModus) => Promise<EintragUploadErgebnis>
  stopUpload: () => void
}

export const TELEFON_SPALTEN: ImportSpalte[] = [
  { feld: 'telefonartId', titel: 'ID Telefonart', breite: 130 },
  { feld: 'telefonart', titel: 'Telefonart', breite: 160, immer: true },
  { feld: 'telefonnummer', titel: 'Telefonnummer', breite: 180, immer: true },
  { feld: 'bemerkung', titel: 'Bemerkung', breite: 240, langtext: true },
  { feld: 'gesperrt', titel: 'Gesperrt', breite: 110 },
  { feld: 'sortierung', titel: 'Sortierung', breite: 120 },
]

export const SCHUELER_BETRIEB_SPALTEN: ImportSpalte[] = [
  { feld: 'betriebId', titel: 'ID Betrieb', breite: 110 },
  { feld: 'betrieb', titel: 'Betrieb', breite: 240, immer: true, langtext: true },
  { feld: 'strasse', titel: 'Straße', breite: 170 },
  { feld: 'hausnummer', titel: 'Hausnummer', breite: 120 },
  { feld: 'plz', titel: 'PLZ', breite: 90 },
  { feld: 'ort', titel: 'Ort', breite: 140 },
  { feld: 'telefon', titel: 'Telefon Betrieb', breite: 150 },
  { feld: 'vertragsbeginn', titel: 'Vertragsbeginn', breite: 140, immer: true },
  { feld: 'vertragsende', titel: 'Vertragsende', breite: 140, immer: true },
  { feld: 'ansprechpartner', titel: 'Ansprechpartner', breite: 170 },
  { feld: 'betreuungslehrer', titel: 'Betreuungslehrkraft', breite: 160 },
  { feld: 'beschaeftigungsart', titel: 'Beschäftigungsart', breite: 160 },
  { feld: 'nameAusbilder', titel: 'Ausbilder', breite: 150 },
  { feld: 'istPraktikum', titel: 'Praktikum', breite: 110 },
  { feld: 'erhaeltAnschreiben', titel: 'Erhält Anschreiben', breite: 160 },
]

export const KAOA_SPALTEN: ImportSpalte[] = [
  { feld: 'schuljahr', titel: 'Schuljahr', breite: 110, immer: true },
  { feld: 'abschnitt', titel: 'Abschnitt', breite: 110, immer: true },
  { feld: '_jahrgang', titel: 'Jahrgang', breite: 110, immer: true, nurAnzeige: true },
  { feld: 'zusatzmerkmal', titel: 'Zusatzmerkmal', breite: 160, immer: true },
  { feld: 'anschlussoption', titel: 'Anschlussoption', breite: 160 },
  { feld: 'berufsfeld', titel: 'Berufsfeld', breite: 130 },
  { feld: 'ebene4', titel: 'Ebene 4', breite: 140 },
  { feld: 'bemerkung', titel: 'Bemerkung', breite: 240, langtext: true },
]

export const ABITUR_SPALTEN: ImportSpalte[] = [
  { feld: 'ab1', titel: '1. Abiturfach (LK)', breite: 100, immer: true },
  { feld: 'ab2', titel: '2. Abiturfach (LK)', breite: 100, immer: true },
  { feld: 'ab3', titel: '3. Abiturfach', breite: 100, immer: true },
  { feld: 'ab4', titel: '4. Abiturfach', breite: 100, immer: true },
  { feld: 'ab5', titel: '5. Abiturfach', breite: 100 },
  { feld: 'ab6', titel: '6. Abiturfach', breite: 100 },
  { feld: 'ab7', titel: '7. Abiturfach', breite: 100 },
  { feld: 'ab8', titel: '8. Abiturfach', breite: 100 },
  { feld: '_statistik', titel: 'Statistikkürzel', breite: 170, immer: true, nurAnzeige: true },
  { feld: 'note', titel: 'Abiturnote', breite: 110, immer: true },
  { feld: 'zugelassen', titel: 'Zugelassen', breite: 115, immer: true },
  { feld: 'bestanden', titel: 'Bestanden', breite: 110, immer: true },
  { feld: 'zurueckgetreten', titel: 'Zurückgetreten', breite: 135 },
  { feld: '_umfang', titel: 'Fachangaben', breite: 130, nurAnzeige: true },
  { feld: '_abschnitt', titel: 'Abiturabschnitt', breite: 300, immer: true, nurAnzeige: true },
]

export const BELEGUNG_SPALTEN: ImportSpalte[] = [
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

export const PRUEFUNG_SPALTEN: ImportSpalte[] = [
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
