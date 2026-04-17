import { LayoutDashboard, FolderOpen, PieChart } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Page = 'overview' | 'projects' | 'activity'

interface NavItem { id: Page; label: string; icon: React.ElementType }

const NAV: NavItem[] = [
  { id: 'overview',  label: 'Overview',  icon: LayoutDashboard },
  { id: 'projects',  label: 'Projects',  icon: FolderOpen },
  { id: 'activity',  label: 'Activity',  icon: PieChart },
]

interface SidebarProps {
  current: Page
  onChange: (page: Page) => void
}

export function Sidebar({ current, onChange }: SidebarProps) {
  return (
    <aside className="w-52 shrink-0 border-r border-border bg-surface flex flex-col py-4 gap-1">
      {NAV.map(({ id, label, icon: Icon }) => {
        const active = current === id
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={cn(
              'flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm font-medium transition-all duration-150 text-left w-[calc(100%-16px)]',
              active
                ? 'bg-accent/15 text-accent-light border border-accent/20'
                : 'text-muted hover:bg-white/5 hover:text-text-base border border-transparent'
            )}
          >
            <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-accent-light' : 'text-muted')} />
            {label}
            {active && (
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-accent-light" />
            )}
          </button>
        )
      })}
    </aside>
  )
}
