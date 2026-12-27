import React from 'react'
import Link from 'next/link'
import { BrandLogo } from './BrandLogo'

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/10 py-8 px-6 md:px-12 mt-16">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-col items-center md:items-start gap-1">
          <BrandLogo size="sm" />
          <p className="text-xs text-white/50 mt-1">
            Digital authenticity verification
          </p>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-6 text-xs text-white/60">
          <Link href="/privacy" className="hover:text-white">
            Privacy Policy
          </Link>
          <Link href="/dashboard/privacy" className="hover:text-white">
            Privacy Center
          </Link>
          <Link href="/dashboard/security" className="hover:text-white">
            Security
          </Link>
          <Link href="/dashboard/developer" className="hover:text-white">
            API & Docs
          </Link>
          <Link href="/dashboard/reports" className="hover:text-white">
            Reports
          </Link>
        </nav>
      </div>
    </footer>
  )
}

export default Footer
