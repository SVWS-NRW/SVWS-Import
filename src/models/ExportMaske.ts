export type ExportFormat = 'csv' | 'json'

/** Inhalt einer Exportmaske, so wie er auf dem Server gespeichert wird */
export interface ExportMaskeInhalt {
  name: string
  /** Feldschlüssel in Spaltenreihenfolge */
  felder: string[]
  format: ExportFormat
}

export interface ExportMaske extends ExportMaskeInhalt {
  /** Schlüssel des Eintrags in der Client-Konfiguration */
  schluessel: string
}

/** Liefert null bei leeren (gelöschten) oder unlesbaren Einträgen */
export function parseExportMaske(wert: string): ExportMaskeInhalt | null {
  try {
    const m = JSON.parse(wert) as Partial<ExportMaskeInhalt> | null
    if (!m || typeof m.name !== 'string' || !Array.isArray(m.felder)) return null
    return {
      name: m.name,
      felder: m.felder.filter(f => typeof f === 'string'),
      format: m.format === 'json' ? 'json' : 'csv',
    }
  } catch {
    return null
  }
}
