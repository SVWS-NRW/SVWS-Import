/** ID des Bundeslandes Nordrhein-Westfalen im CoreType „Laender“ */
export const ID_BUNDESLAND_NRW = 1050

/**
 * Amtlicher Kreisschlüssel (5-stellig, wie in der GeoNames-Datei) → Kfz-Unterscheidungszeichen
 * für alle 53 Kreise und kreisfreien Städte in Nordrhein-Westfalen. Das Kennzeichen wird als
 * Kreis des Ortes gespeichert (Spalte K_Ort.Kreis, höchstens 3 Zeichen).
 */
export const KFZ_KENNZEICHEN_NRW: ReadonlyMap<string, string> = new Map([
  // Regierungsbezirk Düsseldorf
  ['05111', 'D'],   // Düsseldorf
  ['05112', 'DU'],  // Duisburg
  ['05113', 'E'],   // Essen
  ['05114', 'KR'],  // Krefeld
  ['05116', 'MG'],  // Mönchengladbach
  ['05117', 'MH'],  // Mülheim an der Ruhr
  ['05119', 'OB'],  // Oberhausen
  ['05120', 'RS'],  // Remscheid
  ['05122', 'SG'],  // Solingen
  ['05124', 'W'],   // Wuppertal
  ['05154', 'KLE'], // Kreis Kleve
  ['05158', 'ME'],  // Kreis Mettmann
  ['05162', 'NE'],  // Rhein-Kreis Neuss
  ['05166', 'VIE'], // Kreis Viersen
  ['05170', 'WES'], // Kreis Wesel
  // Regierungsbezirk Köln
  ['05314', 'BN'],  // Bonn
  ['05315', 'K'],   // Köln
  ['05316', 'LEV'], // Leverkusen
  ['05334', 'AC'],  // Städteregion Aachen
  ['05358', 'DN'],  // Kreis Düren
  ['05362', 'BM'],  // Rhein-Erft-Kreis
  ['05366', 'EU'],  // Kreis Euskirchen
  ['05370', 'HS'],  // Kreis Heinsberg
  ['05374', 'GM'],  // Oberbergischer Kreis
  ['05378', 'GL'],  // Rheinisch-Bergischer Kreis
  ['05382', 'SU'],  // Rhein-Sieg-Kreis
  // Regierungsbezirk Münster
  ['05512', 'BOT'], // Bottrop
  ['05513', 'GE'],  // Gelsenkirchen
  ['05515', 'MS'],  // Münster
  ['05554', 'BOR'], // Kreis Borken
  ['05558', 'COE'], // Kreis Coesfeld
  ['05562', 'RE'],  // Kreis Recklinghausen
  ['05566', 'ST'],  // Kreis Steinfurt
  ['05570', 'WAF'], // Kreis Warendorf
  // Regierungsbezirk Detmold
  ['05711', 'BI'],  // Bielefeld
  ['05754', 'GT'],  // Kreis Gütersloh
  ['05758', 'HF'],  // Kreis Herford
  ['05762', 'HX'],  // Kreis Höxter
  ['05766', 'LIP'], // Kreis Lippe
  ['05770', 'MI'],  // Kreis Minden-Lübbecke
  ['05774', 'PB'],  // Kreis Paderborn
  // Regierungsbezirk Arnsberg
  ['05911', 'BO'],  // Bochum
  ['05913', 'DO'],  // Dortmund
  ['05914', 'HA'],  // Hagen
  ['05915', 'HAM'], // Hamm
  ['05916', 'HER'], // Herne
  ['05954', 'EN'],  // Ennepe-Ruhr-Kreis
  ['05958', 'HSK'], // Hochsauerlandkreis
  ['05962', 'MK'],  // Märkischer Kreis
  ['05966', 'OE'],  // Kreis Olpe
  ['05970', 'SI'],  // Kreis Siegen-Wittgenstein
  ['05974', 'SO'],  // Kreis Soest
  ['05978', 'UN'],  // Kreis Unna
])

/** Body für POST /db/{schema}/orte/create (OrtCreateRequest im SVWS-Server) */
export interface OrtApiPayload {
  plz: string
  ortsname: string
  kreis: string | null
  idBundesland: number
  sortierung: number
  istSichtbar: boolean
  istAenderbar: boolean
}

/** Eintrag aus GET /db/{schema}/orte (OrtKatalogEintrag) */
export interface OrtDetails {
  id: number
  plz: string | null
  ortsname: string | null
  kreis: string | null
  idBundesland: number | null
  sortierung: number
  istSichtbar: boolean
  istAenderbar: boolean
  referenziertInAnderenTabellen?: boolean
}

export interface OrtImportRow {
  _id: string
  _valid: boolean
  _errors: string[]
  _sent: boolean
  /** Ort mit gleicher PLZ und gleichem Namen ist bereits in der Datenbank */
  _vorhanden: boolean
  /** Fehlermeldung des Servers beim letzten Sendeversuch; wird beim Bearbeiten der Zeile verworfen */
  _serverError?: string
  plz: string
  ort: string
  kreis: string
}

/** Schlüssel für den Abgleich von Orten: PLZ und Ortsname ohne Groß-/Kleinschreibung */
export function ortSchluessel(plz: string, ortsname: string): string {
  return `${plz.trim()}|${ortsname.trim().toLowerCase()}`
}

/** Kombination aus PLZ und Ort aus einer Importdatei, die nicht im Ortskatalog steht */
export interface FehlenderOrt {
  /** ortSchluessel(plz, ort) */
  schluessel: string
  plz: string
  ort: string
  /** Anzahl der Zeilen mit dieser Kombination */
  anzahl: number
  /** Katalogeinträge mit gleicher PLZ oder gleich geschriebenem Namen, z. B. bei Tippfehlern */
  vorschlaege: OrtDetails[]
  /** Vorschlag, der bis auf Schreibweise (Umlaute, Groß-/Kleinschreibung, Satzzeichen) gleich ist */
  gleicherName?: OrtDetails
  /** Kreis eines Katalogeintrags mit gleicher PLZ als Vorbelegung */
  kreisVorschlag: string
  /** Grund, warum der Ort so nicht angelegt werden kann */
  nichtAnlegbar?: string
}

export type FehlenderOrtEntscheidung =
  | { typ: 'anlegen'; kreis: string }
  | { typ: 'ersetzen'; ort: OrtDetails }
  | { typ: 'ignorieren' }

export function ortImportToApi(row: Pick<OrtImportRow, 'plz' | 'ort' | 'kreis'>): OrtApiPayload {
  const kreis = row.kreis.trim()
  return {
    plz: row.plz.trim(),
    ortsname: row.ort.trim(),
    kreis: kreis || null,
    idBundesland: ID_BUNDESLAND_NRW,
    sortierung: 32000,
    istSichtbar: true,
    istAenderbar: true,
  }
}
