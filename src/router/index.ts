import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { AppBereich } from '@/models/Berechtigungen'
import ConnectView from '@/views/ConnectView.vue'
import ImportView from '@/views/ImportView.vue'
import ImportWizardView from '@/views/ImportWizardView.vue'
import ExportView from '@/views/ExportView.vue'
import SchuelerView from '@/views/SchuelerView.vue'
import LehrerView from '@/views/LehrerView.vue'
import KlassenView from '@/views/KlassenView.vue'
import JahrgaengeView from '@/views/JahrgaengeView.vue'
import FaecherView from '@/views/FaecherView.vue'
import BetriebeView from '@/views/BetriebeView.vue'
import SchuljahresabschnitteView from '@/views/SchuljahresabschnitteView.vue'
import FloskelView from '@/views/FloskelView.vue'
import AnkreuzkompetenzView from '@/views/AnkreuzkompetenzView.vue'
import OrteView from '@/views/OrteView.vue'
import UnterrichtView from '@/views/UnterrichtView.vue'
import TeilleistungenView from '@/views/TeilleistungenView.vue'
import AbiturView from '@/views/AbiturView.vue'
import WeitereKatalogeView from '@/views/WeitereKatalogeView.vue'
import SchuleView from '@/views/SchuleView.vue'
import StatistikView from '@/views/StatistikView.vue'
import StatistikImportView from '@/views/StatistikImportView.vue'
import HelpView from '@/views/HelpView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    /** Benötigter Bereich; ohne Angabe reicht die Anmeldung */
    bereich?: AppBereich
    /** Eigene Ansicht ohne Navigationsleiste */
    ohneNavigation?: boolean
  }
}

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/connect',
    },
    {
      path: '/connect',
      name: 'connect',
      component: ConnectView,
    },
    {
      path: '/import',
      name: 'import',
      component: ImportView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/wizard',
      name: 'wizard',
      component: ImportWizardView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      // vom Anmeldeformular aus, noch ohne Anmeldung: legt erst das Schema an, an dem man sich anmeldet
      path: '/statistik-import',
      name: 'statistikImport',
      component: StatistikImportView,
      meta: { ohneNavigation: true },
    },
    {
      // ohne Parameter: Kachelübersicht, mit Parameter: Exportseite der Kachel (z. B. /export/schueler)
      path: '/export/:tile?',
      name: 'export',
      component: ExportView,
      meta: { requiresAuth: true, bereich: 'export' },
    },
    {
      path: '/schueler',
      name: 'schueler',
      component: SchuelerView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/lehrer',
      name: 'lehrer',
      component: LehrerView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/klassen',
      name: 'klassen',
      component: KlassenView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/jahrgaenge',
      name: 'jahrgaenge',
      component: JahrgaengeView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/faecher',
      name: 'faecher',
      component: FaecherView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/betriebe',
      name: 'betriebe',
      component: BetriebeView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/schuljahresabschnitte',
      name: 'schuljahresabschnitte',
      component: SchuljahresabschnitteView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/floskeln',
      name: 'floskeln',
      component: FloskelView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/ankreuzkompetenzen',
      name: 'ankreuzkompetenzen',
      component: AnkreuzkompetenzView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/orte',
      name: 'orte',
      component: OrteView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      // frühere Adresse der Kachel „Ortsteile verwalten“
      path: '/ortsteile',
      redirect: { name: 'orte' },
    },
    {
      path: '/unterricht',
      name: 'unterricht',
      component: UnterrichtView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/teilleistungen',
      name: 'teilleistungen',
      component: TeilleistungenView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/abitur',
      name: 'abitur',
      component: AbiturView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/kataloge',
      name: 'kataloge',
      component: WeitereKatalogeView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/schule',
      name: 'schule',
      component: SchuleView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/statistik',
      name: 'statistik',
      component: StatistikView,
      meta: { requiresAuth: true, bereich: 'import' },
    },
    {
      path: '/hilfe',
      name: 'help',
      component: HelpView,
      meta: { requiresAuth: true },
    },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isConnected) {
    return { name: 'connect' }
  }
  if (to.meta.bereich && !auth.darfNutzen(to.meta.bereich)) {
    return { name: auth.startRoute }
  }
})

export default router
