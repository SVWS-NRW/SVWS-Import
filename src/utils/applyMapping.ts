import type { RawImportData } from '@/models/RawImportData'
import type { ColumnMapping } from '@/models/ColumnMapping'
import type { ImportModule, MappedRow, ImportContext } from '@/models/ImportSchema'

export function applyMapping(
  rawData: RawImportData,
  mapping: ColumnMapping,
  module: ImportModule,
  context: ImportContext = {},
): MappedRow[] {
  const sourceToTarget = new Map<string, string>()
  for (const a of mapping.assignments) {
    if (a.targetFieldKey !== null) {
      sourceToTarget.set(a.sourceColumn, a.targetFieldKey)
    }
  }

  return rawData.rows.map(rawRow => {
    const row: Record<string, unknown> = {
      _id: crypto.randomUUID(),
      _valid: false,
      _errors: [],
      _sent: false,
    }

    for (const [srcCol, targetKey] of sourceToTarget) {
      row[targetKey] = rawRow[srcCol] ?? ''
    }

    if (module.ergaenzeZeile) Object.assign(row, module.ergaenzeZeile(row as MappedRow, context))

    const errors: string[] = []
    for (const field of module.fields) {
      const value = String(row[field.key] ?? '').trim()
      if (field.required && !value) {
        errors.push(`${field.label}: Pflichtfeld fehlt`)
      } else if (field.validate && value) {
        const err = field.validate(value, context, row as MappedRow)
        if (err) errors.push(`${field.label}: ${err}`)
      }
    }

    row._valid = errors.length === 0
    row._errors = errors

    return row as MappedRow
  })
}
