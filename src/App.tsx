import { useEffect } from 'react'
import { useData } from './lib/store'
import { useRoute } from './lib/route'
import { applyTheme, findTheme } from './lib/theme'
import { closePaywall, useUi } from './lib/ui'
import { Shell } from './components/Shell'
import { QuickAdd } from './components/QuickAdd'
import { Paywall } from './components/Paywall'
import { Onboarding } from './views/Onboarding'
import { YearHome } from './views/YearHome'
import { MonthView } from './views/MonthView'
import { WeekView } from './views/WeekView'
import { DayView } from './views/DayView'
import { HabitsView } from './views/HabitsView'
import { GoalsView } from './views/GoalsView'
import { FinanceView } from './views/FinanceView'
import { BusinessView } from './views/BusinessView'
import { JournalView } from './views/JournalView'
import { ReviewView } from './views/ReviewView'
import { ProgressView } from './views/ProgressView'
import { ReportView } from './views/ReportView'
import { InvoiceView } from './views/InvoiceView'
import { ThemesView } from './views/ThemesView'
import { useReminders } from './lib/useReminders'

export const App = () => {
  const data = useData()
  const route = useRoute()
  const ui = useUi()
  const { themeId, font, density, onboarded } = data.settings

  useReminders()

  useEffect(() => {
    applyTheme(findTheme(themeId), font, density)
  }, [themeId, font, density])

  if (!onboarded) return <Onboarding />

  const screens = {
    home: <YearHome />,
    month: <MonthView month={route.param} />,
    week: <WeekView date={route.param} />,
    day: <DayView date={route.param} />,
    habits: <HabitsView />,
    goals: <GoalsView month={route.param} />,
    finance: <FinanceView />,
    business: <BusinessView />,
    journal: <JournalView date={route.param} />,
    review: <ReviewView />,
    progress: <ProgressView />,
    report: <ReportView year={route.param} />,
    invoice: <InvoiceView id={route.param} />,
    settings: <ThemesView />,
  }

  return (
    <>
      <Shell view={route.view}>{screens[route.view]}</Shell>
      {ui.quickOpen && <QuickAdd />}
      {ui.paywall && <Paywall reason={ui.paywall} onClose={closePaywall} />}
      {ui.toast && <div className="toast" role="status">{ui.toast}</div>}
    </>
  )
}
