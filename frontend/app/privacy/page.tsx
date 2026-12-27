import React from 'react'
import Link from 'next/link'
import {
  ShieldCheck,
  Lock,
  Cpu,
  Database,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  Mail,
  Building,
  Calendar,
  Layers,
  FileKey,
} from 'lucide-react'
import { GlassCard } from '@/components/ui/GlassCard'
import { GlassButton } from '@/components/ui/GlassButton'
import { GlassBadge } from '@/components/ui/GlassBadge'

export const metadata = {
  title: 'Privacy Policy — Privacy Eye',
  description: 'Transparent disclosure of data handling, in-memory processing, zero-retention defaults, and user rights.',
}

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-canvas text-white selection:bg-white/25 selection:text-white">
      <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link href="/">
            <GlassButton variant="ghost" size="sm" icon={<ArrowLeft className="w-4 h-4" />}>
              Back to Home
            </GlassButton>
          </Link>
          <div className="flex items-center gap-2">
            <GlassBadge status="safe" label="POLICY V1.0.0" />
            <span className="text-xs text-white/40 font-mono">EFFECTIVE: OCT 2026</span>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-white">Privacy Policy</h1>
          <p className="text-sm text-white/60 max-w-2xl">
            Privacy Eye processes media in memory by default with zero unconsented file storage.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white/5 border border-white/15 space-y-1.5">
          <div className="flex items-center gap-2 text-white font-semibold text-sm">
            <Lock className="w-4 h-4 text-white" />
            <span>In-Memory Processing by Default</span>
          </div>
          <p className="text-xs text-white/75 leading-relaxed">
            Uploaded media exists only in RAM during analysis and is discarded immediately on response.
          </p>
        </div>

        <div className="space-y-6 text-sm">
          <GlassCard variant="elevated" className="p-6 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4" /> 1. Data Scope
            </h2>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-white/70">
              <li><strong className="text-white">Transient Media:</strong> Submitted image, video, and audio payloads analyzed in memory.</li>
              <li><strong className="text-white">Telemetry:</strong> File hashes, MIME type, latency, and detection scores.</li>
              <li><strong className="text-white">Live Scan:</strong> Eye crops and facial landmark deltas kept strictly in session memory unless consented.</li>
              <li><strong className="text-white">Consent Logs:</strong> Opt-in audit records for optional history and dataset contributions.</li>
            </ul>
          </GlassCard>

          <GlassCard variant="elevated" className="p-6 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-status-safe" /> 2. Media Lifecycle
            </h2>
            <ol className="list-decimal list-inside space-y-1 text-xs text-white/70">
              <li>Received in memory over encrypted transport.</li>
              <li>Validated and scored for liveness, frequency residuals, and boundary seams.</li>
              <li>Raw buffer purged immediately upon completion via <code className="text-white bg-white/10 px-1 rounded">try...finally</code>.</li>
            </ol>
          </GlassCard>

          <GlassCard variant="elevated" className="p-6 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> 3. Your Controls
            </h2>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-white/70">
              <li><strong className="text-white">Export:</strong> Download your structured JSON archive anytime from Privacy Center.</li>
              <li><strong className="text-white">Erasure:</strong> Delete individual scan logs or purge history in one click.</li>
              <li><strong className="text-white">Zero Third-Party Sharing:</strong> Media is never forwarded externally without explicit opt-in.</li>
            </ul>
          </GlassCard>

          <GlassCard variant="elevated" className="p-6 space-y-2 border border-white/10">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-status-warning" /> 4. Scope &amp; Contact
            </h2>
            <p className="text-xs text-white/70 leading-relaxed">
              Scores are probabilistic indicators and can be affected by heavy compression or poor lighting. Privacy questions: <span className="font-mono text-white">privacy@privacyeye.ai</span>.
            </p>
          </GlassCard>
        </div>

        {/* Footer Navigation */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-white/8 text-xs text-white/50">
          <p>© 2026 Privacy Eye Platform. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/dashboard/privacy" className="hover:text-white transition-colors">
              Privacy Sovereignty Center
            </Link>
            <span>·</span>
            <Link href="/dashboard" className="hover:text-white transition-colors">
              Open Dashboard
            </Link>
            <span>·</span>
            <Link href="/" className="hover:text-white transition-colors">
              Platform Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
