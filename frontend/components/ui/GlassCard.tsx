import React from 'react'
import clsx from 'clsx'

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'base' | 'elevated' | 'floating' | 'interactive'
  glow?: 'none' | 'blue' | 'violet' | 'safe'
  children: React.ReactNode
  className?: string
}

export const GlassCard: React.FC<GlassCardProps> = ({
  variant = 'base',
  glow = 'none',
  children,
  className,
  ...props
}) => {
  const variantStyles = {
    base: 'glass-surface',
    elevated: 'glass-card',
    floating: 'glass-floating',
    interactive: 'glass-card-interactive',
  }[variant]

  const glowStyles = {
    none: '',
    blue: 'border-white/25',
    violet: 'border-white/20',
    safe: 'border-status-safe/30',
  }[glow]

  return (
    <div
      className={clsx(
        variantStyles,
        glowStyles,
        'relative p-6',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export default GlassCard
