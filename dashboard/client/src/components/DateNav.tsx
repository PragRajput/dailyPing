import { Button } from '@/components/ui/button'
import { formatDateLabel, getTodayLocal } from '@/lib/helpers'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface DateNavProps {
  currentDate: string
  onNavigate: (delta: number) => void
}

export function DateNav({ currentDate, onNavigate }: DateNavProps) {
  const isToday = currentDate >= getTodayLocal()

  return (
    <nav className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onNavigate(-1)}
        title="Previous day"
        className="h-8 w-8"
      >
        <ChevronLeft className="w-4 h-4" />
      </Button>
      <span className="text-sm font-medium text-text-base min-w-[90px] text-center">
        {formatDateLabel(currentDate)}
      </span>
      <Button
        variant="outline"
        size="icon"
        onClick={() => onNavigate(1)}
        disabled={isToday}
        title="Next day"
        className="h-8 w-8"
      >
        <ChevronRight className="w-4 h-4" />
      </Button>
    </nav>
  )
}
