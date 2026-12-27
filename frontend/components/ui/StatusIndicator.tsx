import React from 'react'
import clsx from 'clsx'

interface StatusIndicatorProps {
  status: 'safe' | 'warning' | 'danger' | 'undetermined' | 'active'
  label?: string
  sublabel?: string
  className?: string
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  label,
  sublabel,
  className,
}) => {
  const dotColor = {
    safe: 'bg-status-safe',
    active: 'bg-white',
    warning: 'bg-status-warning',
    danger: 'bg-status-danger',
    undetermined: 'bg-status-undetermined',
  }[status]

  return (
    <div className={clsx('inline-flex items-center gap-2', className)}>
      <span className={clsx('inline-block rounded-full h-2.5 w-2.5', dotColor)} />
      {label && (
        <div className="flex flex-col">
          <span className="text-xs font-semibold tracking-wide text-white uppercase">{label}</span>
          {sublabel && (
            <span className="text-[11px] text-white/50">{sublabel}</span>
          )}
        </div>
      )}
    </div>
  )
}

export default StatusIndicator
