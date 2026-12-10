import { Fragment } from 'react'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { Wordmark } from '../brand/Wordmark'
import { RideButton } from './RideButton'
import { cn } from '../ui/cn'
import { ChooserDialog } from '../features/devices/ChooserDialog'
import { DeviceStatusBar } from '../features/devices/DeviceStatusBar'
import { RecoveryBanner } from '../features/ride/RecoveryBanner'
import { ReportBugDialog, ReportBugLink } from '../features/support/ReportBugDialog'
import { BikeFundLink } from '../features/support/BikeFund'
import { AccountLink } from '../features/account/AccountButton'
import { TermsPrompt } from '../features/community/TermsPrompt'
import { UpdateReadyLink } from '../features/updates/UpdatesField'
import { WhatsNewDialog } from '../features/whats-new/WhatsNewDialog'
import { useGlobalHotkeys } from './hotkeys'
import { ToastHost } from './ToastHost'
import { MobileTabBar, MobileTopBar } from './MobileNav'
import { badgeText, GROUP_LABEL } from './nav'
import { useNavItems } from './use-nav'
import { WardrobeSync } from '../wardrobe/WardrobeSync'
import { useCommunity } from '../community/runtime'

export function AppShell() {
  useGlobalHotkeys()
  const nav = useNavItems()
  return (
    <div className="flex h-full flex-col md:flex-row">
      <MobileTopBar />
      <aside className="hidden md:flex w-[208px] shrink-0 flex-col border-r border-line bg-panel">
        {/* traffic-light gutter + window drag area */}
        <div className="drag-region h-11" />
        <div className="px-5 pb-5 pt-1 [@media(max-height:820px)]:pb-2">
          <Wordmark className="h-9 w-auto text-ink" />
        </div>
        <RideButton />
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 pb-2" aria-label="Main">
          {nav
            .filter((n) => n.group !== 'setup')
            .map((n, i, all) => (
              <Fragment key={n.to}>
                {/* a group's label over its first tab */}
                {GROUP_LABEL[n.group] && all[i - 1]?.group !== n.group && <div className="eyebrow px-3 pb-0.5 pt-3 text-ink-faint [@media(max-height:820px)]:pt-1.5">{GROUP_LABEL[n.group]}</div>}
                <NavLink item={n} />
                {n.to === '/community' && <CrewLinks />}
              </Fragment>
            ))}
        </nav>
        {/* reporting a bug and the bike fund, as two icons spread across above the line */}
        <div className="flex items-center justify-evenly px-2 pb-1">
          <ReportBugLink />
          <BikeFundLink />
        </div>
        {/* setting the app up: at the foot, out of the way of the pages ridden from every day */}
        <nav className="flex flex-col gap-0.5 border-t border-line px-2 pb-1 pt-2" aria-label="Setup">
          {nav
            .filter((n) => n.group === 'setup')
            .map((n) => (
              <NavLink key={n.to} item={n} />
            ))}
        </nav>
        <UpdateReadyLink />
        <AccountLink />
      </aside>
      <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="drag-region absolute inset-x-0 top-0 z-10 hidden h-11 items-center justify-end px-4 md:flex">
          <DeviceStatusBar />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <RecoveryBanner />
          <Outlet />
        </div>
      </main>
      <MobileTabBar />
      <ChooserDialog />
      <ToastHost />
      <ReportBugDialog />
      <WhatsNewDialog />
      <TermsPrompt />
      <WardrobeSync />
    </div>
  )
}


/** One of the sidebar's tabs, with its count when something's waiting there. */
function NavLink({ item: { to, label, icon: Icon, badge, badgeLabel } }: { item: ReturnType<typeof useNavItems>[number] }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: to === '/' }}
      // a little tighter on a short window (the smallest the Mac app goes is 700 px), so every tab fits without scrolling
      className={cn('no-drag group flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-dim transition-colors [@media(max-height:820px)]:py-1', 'hover:bg-panel-2 hover:text-ink')}
      activeProps={{ className: 'bg-panel-3 text-ink [&>svg]:text-accent [&>svg]:opacity-100' }}
    >
      <Icon className="size-4 shrink-0 opacity-80 group-hover:opacity-100" aria-hidden />
      {label}
      {badge > 0 && (
        <span className="ml-auto rounded-full bg-accent px-1.5 text-[10px] font-semibold leading-4 text-on-accent" aria-label={badgeLabel}>
          {badgeText(badge)}
        </span>
      )}
    </Link>
  )
}

/** While Community is open, the rider's crews under it, each a way to its Home tab. */
function CrewLinks() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const crews = useCommunity((s) => s.crews).filter((c) => c.myStatus === 'member')
  if (!path.startsWith('/community') || crews.length === 0) return null
  return (
    <div className="ml-5 flex flex-col gap-0.5 border-l border-line py-0.5 pl-2" aria-label="Your crews" role="group" data-testid="sidebar-crews">
      {crews.map((c) => (
        <Link
          key={c.id}
          to="/community/crew/$crewId"
          params={{ crewId: c.id }}
          search={{ tab: 'home' }}
          className="no-drag truncate rounded-md px-2 py-1 text-xs text-ink-dim transition-colors hover:bg-panel-2 hover:text-ink [@media(max-height:820px)]:py-0.5"
          activeOptions={{ includeSearch: false }}
          activeProps={{ className: 'bg-panel-2 font-semibold text-ink' }}
        >
          {c.name}
        </Link>
      ))}
    </div>
  )
}
