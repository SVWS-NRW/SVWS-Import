import type { ImportModule } from '@/models/ImportSchema'

export const jahrgaengeSchema: ImportModule = {
  id: 'jahrgaenge',
  entityType: 'jahrgaenge',
  moduleType: 'stammdaten',
  label: 'Jahrgänge',
  description: 'Jahrgangsstufen anlegen: Kürzel, Bezeichnung, ASD-Jahrgang, Sortierung',
  icon: 'pi pi-calendar',
  comingSoon: true,
  fields: [],
}
