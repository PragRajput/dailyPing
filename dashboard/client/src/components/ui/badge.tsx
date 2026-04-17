import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-border bg-surface2 text-text-base',
        created:
          'border-blue-500/40 bg-blue-500/10 text-blue-400',
        edited:
          'border-green-500/40 bg-green-500/10 text-green-400',
        viewed:
          'border-border bg-surface2 text-muted',
        deleted:
          'border-red-500/40 bg-red-500/10 text-red-400',
        renamed:
          'border-violet-500/40 bg-violet-500/10 text-violet-300',
        lang:
          'border-purple-500/40 bg-purple-500/10 text-purple-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
