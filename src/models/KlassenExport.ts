import { schuljahrLabel, vergleicheAbschnitte, type Schuljahresabschnitt } from '@/models/Schule'

/** Klasse so, wie `/klassen/details/abschnitt/{id}` sie liefert (nur die exportierten Felder) */
export interface KlasseExportQuelle {
  id: number
  idSchuljahresabschnitt: number
  kuerzel: string | null
  idJahrgang?: number | null
  beschreibung?: string | null
  parallelitaet?: string | null
  sortierung?: number | null
  teilstandort?: string | null
  klassenLeitungen?: number[]
  schueler?: unknown[]
  kuerzelFolgeklasse?: string | null
  kuerzelVorgaengerklasse?: string | null
  pruefungsordnung?: string | null
  noteneingabeGesperrt?: boolean | null
  verwendungAnkreuzkompetenzen?: boolean | null
  beginnSommersemester?: boolean | null
}

export interface KlassenExportSpalte { key: string; label: string }

/**
 * Spaltenreihenfolge und -namen entsprechen dem Klassen-Import (examples/klassen.csv),
 * damit eine exportierte Datei wieder eingelesen werden kann. `klassenId` und `anzahlSchueler` kommen dazu.
 */
export const KLASSEN_EXPORT_SPALTEN: KlassenExportSpalte[] = [
  { key: 'schuljahr', label: 'Schuljahr' },
  { key: 'abschnitt', label: 'Abschnitt' },
  { key: 'kuerzel', label: 'Kürzel' },
  { key: 'beschreibung', label: 'Beschreibung' },
  { key: 'jahrgang', label: 'Jahrgang' },
  { key: 'parallelitaet', label: 'Parallelität' },
  { key: 'folgeklasse', label: 'Folgeklasse' },
  { key: 'vorgaengerklasse', label: 'Vorgängerklasse' },
  { key: 'sortierung', label: 'Sortierung' },
  { key: 'teilstandort', label: 'Teilstandort' },
  { key: 'noteneingabeGesperrt', label: 'Noteneingabe gesperrt' },
  { key: 'verwendungAnkreuzkompetenzen', label: 'Ankreuzkompetenzen' },
  { key: 'pruefungsordnung', label: 'Prüfungsordnung' },
  { key: 'beginnSommersemester', label: 'Beginn Sommersemester' },
  { key: 'klassenlehrer', label: 'Klassenleitung' },
  { key: 'klassenId', label: 'Klassen-ID' },
  { key: 'anzahlSchueler', label: 'Anzahl Schüler' },
]

export interface KlassenExportKataloge {
  /** Jahrgangs-ID → Kürzel */
  jahrgaenge: Map<number, string>
  /** Lehrer-ID → Kürzel */
  lehrer: Map<number, string>
}

const jaNein = (wert: boolean | null | undefined): string => (wert == null ? '' : wert ? 'Ja' : 'Nein')

/** Eine Exportzeile je Klasse; IDs werden in Kürzel aufgelöst, unbekannte IDs bleiben als Zahl stehen */
export function baueKlassenExportZeile(
  klasse: KlasseExportQuelle,
  abschnitt: Schuljahresabschnitt,
  kataloge: KlassenExportKataloge,
): Record<string, unknown> {
  return {
    schuljahr: abschnitt.schuljahr,
    abschnitt: abschnitt.abschnitt,
    kuerzel: klasse.kuerzel ?? '',
    beschreibung: klasse.beschreibung ?? '',
    jahrgang: klasse.idJahrgang == null ? '' : (kataloge.jahrgaenge.get(klasse.idJahrgang) ?? klasse.idJahrgang),
    parallelitaet: klasse.parallelitaet ?? '',
    folgeklasse: klasse.kuerzelFolgeklasse ?? '',
    vorgaengerklasse: klasse.kuerzelVorgaengerklasse ?? '',
    sortierung: klasse.sortierung ?? '',
    teilstandort: klasse.teilstandort ?? '',
    noteneingabeGesperrt: jaNein(klasse.noteneingabeGesperrt),
    verwendungAnkreuzkompetenzen: jaNein(klasse.verwendungAnkreuzkompetenzen),
    pruefungsordnung: klasse.pruefungsordnung ?? '',
    beginnSommersemester: jaNein(klasse.beginnSommersemester),
    klassenlehrer: (klasse.klassenLeitungen ?? []).map(id => kataloge.lehrer.get(id) ?? String(id)).join(', '),
    klassenId: klasse.id,
    anzahlSchueler: klasse.schueler?.length ?? 0,
  }
}

/** Abschnitte chronologisch, damit die Datei unabhängig von der Klick-Reihenfolge gleich aussieht */
export function sortiereAbschnitte(abschnitte: Schuljahresabschnitt[]): Schuljahresabschnitt[] {
  return [...abschnitte].sort(vergleicheAbschnitte)
}

/** Dateiname-Teil, z. B. „2025-26_1“ für einen, „2024-25_1_bis_2025-26_2“ für mehrere Abschnitte */
export function klassenExportDateiTeil(abschnitte: Schuljahresabschnitt[]): string {
  const teil = (a: Schuljahresabschnitt) => `${schuljahrLabel(a.schuljahr).replace('/', '-')}_${a.abschnitt}`
  const sortiert = sortiereAbschnitte(abschnitte)
  if (sortiert.length === 0) return ''
  return sortiert.length === 1 ? teil(sortiert[0]) : `${teil(sortiert[0])}_bis_${teil(sortiert[sortiert.length - 1])}`
}
