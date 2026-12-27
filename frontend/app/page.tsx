'use client'
import React, { useState } from 'react'
import Link from 'next/link'
import {
  Camera,
  ShieldCheck,
  Layers,
  Activity,
  ArrowRight,
  Eye,
  CheckCircle2,
  Zap,
  X,
} from 'lucide-react'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { GlassCard } from '@/components/ui/GlassCard'
import { GlassButton } from '@/components/ui/GlassButton'
import { GlassBadge } from '@/components/ui/GlassBadge'
import { Footer } from '@/components/layout/Footer'

interface FeatureDetail {
  id: string
  title: string
  subtitle: string
  icon: React.ElementType
  description: string
  metrics: string[]
  liveState: string
}

const FEATURES: FeatureDetail[] = [
  {
    id: 'yunet',
    title: 'YuNet Biometric Tracking',
    subtitle: '5-Point Landmark Alignment',
    icon: Camera,
    description:
      'Tracks eyes, nose tip, and mouth geometry with blinking and 3D parallax to distinguish live people from static photos.',
    metrics: ['Sub-12ms inference latency', 'Pose & blink validation', 'Laplacian clarity check'],
    liveState: 'Active · On-Device YuNet',
  },
  {
    id: 'silentface',
    title: 'Fourier Replay Defense',
    subtitle: '2D-FFT Presentation Check',
    icon: ShieldCheck,
    description:
      'Inspects frequency spectra and screen bezels to catch faces replayed through phones, tablets, or monitors.',
    metrics: ['Dual-scale frequency decomposition', 'Screen moire detection', 'Bezel geometry verification'],
    liveState: 'Active · 2D-FFT Spectra',
  },
  {
    id: 'forensics',
    title: 'Boundary & ELA Forensics',
    subtitle: 'Compression Seam Analysis',
    icon: Activity,
    description:
      'Checks DCT compression consistency and blending seams typical of face-swapped and spliced media.',
    metrics: ['Error level analysis', 'Chroma subsampling checks', 'Boundary seam inspection'],
    liveState: 'Active · ELA Residuals',
  },
  {
    id: 'celebdf',
    title: 'Texture & Gradient Check',
    subtitle: 'Spatial Surface Verification',
    icon: Eye,
    description:
      'Compares high-frequency facial texture and ocular symmetry against natural skin distributions.',
    metrics: ['Laplacian variance gating', 'Boundary chroma continuity', 'Texture realism baseline'],
    liveState: 'Active · Surface Check',
  },
]

export default function LandingPage() {
  const [selectedFeature, setSelectedFeature] = useState<FeatureDetail | null>(null)

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090b]">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <BrandLogo href="/" size="sm" />

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-white/70">
            <a href="#features" className="hover:text-white">
              Engines
            </a>
            <a href="#architecture" className="hover:text-white">
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/dashboard/live-scan" className="btn-secondary text-xs px-4 py-2">
              Live Scan
            </Link>
            <Link href="/dashboard" className="btn-primary text-xs px-4 py-2">
              Open Workspace
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 pt-16 pb-12 w-full text-center space-y-6">
        <div className="flex justify-center">
          <GlassBadge status="neutral" label="ON-DEVICE AUTHENTICITY VERIFICATION" />
        </div>

        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-white max-w-3xl mx-auto leading-tight">
          Verify live human presence and detect synthetic media.
        </h1>

        <p className="text-base md:text-lg text-white/65 max-w-2xl mx-auto leading-relaxed">
          Real-time biometric liveness, mobile screen replay defense, and media forensics executed locally in memory.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/dashboard/live-scan">
            <GlassButton variant="primary" size="lg" icon={<Camera className="w-4 h-4" />}>
              Launch Live Scan
            </GlassButton>
          </Link>
          <Link href="/dashboard">
            <GlassButton variant="secondary" size="lg">
              Open Workspace
            </GlassButton>
          </Link>
        </div>

        {/* Minimalist 3-Metric Row */}
        <div className="pt-8 mt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left sm:text-center">
          <div className="px-4 space-y-1">
            <div className="flex sm:justify-center items-center gap-2 text-white font-mono text-sm font-semibold">
              <Zap className="w-4 h-4 text-white/70" />
              <span>&lt; 12ms Inference</span>
            </div>
            <p className="text-xs text-white/55">On-device YuNet landmark tracking</p>
          </div>

          <div className="px-4 space-y-1 sm:border-x border-white/10">
            <div className="flex sm:justify-center items-center gap-2 text-white font-mono text-sm font-semibold">
              <Layers className="w-4 h-4 text-white/70" />
              <span>5-7s Liveness Window</span>
            </div>
            <p className="text-xs text-white/55">Separates live humans, phones, and photos</p>
          </div>

          <div className="px-4 space-y-1">
            <div className="flex sm:justify-center items-center gap-2 text-white font-mono text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 text-status-safe" />
              <span>0 B Retained</span>
            </div>
            <p className="text-xs text-white/55">Volatile memory cleared immediately</p>
          </div>
        </div>
      </section>

      {/* Feature Engines */}
      <section id="features" className="py-14 px-4 md:px-8 max-w-6xl mx-auto w-full space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Core Verification Engines
          </h2>
          <p className="text-sm text-white/60">
            Select any module to view its verification pipeline details.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon
            return (
              <GlassCard
                key={feat.id}
                variant="interactive"
                onClick={() => setSelectedFeature(feat)}
                className="flex flex-col justify-between space-y-4 p-5"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                    <p className="text-xs text-white/50 font-mono mt-0.5">{feat.subtitle}</p>
                  </div>
                  <p className="text-xs text-white/70 leading-relaxed">{feat.description}</p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] text-status-safe">ACTIVE</span>
                  <span className="text-white/80 font-medium inline-flex items-center gap-1">
                    Details <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </GlassCard>
            )
          })}
        </div>
      </section>

      {/* Feature Modal */}
      {selectedFeature && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-xl rounded-2xl bg-[#111114] border border-white/15 p-6 md:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/15 flex items-center justify-center text-white">
                  <selectedFeature.icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{selectedFeature.title}</h3>
                  <p className="text-xs text-white/50 font-mono">{selectedFeature.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedFeature(null)}
                className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/60 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-white/80">
              <p>{selectedFeature.description}</p>
              <div className="space-y-2">
                {selectedFeature.metrics.map((metric, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center gap-2 text-xs font-mono text-white"
                  >
                    <CheckCircle2 className="w-4 h-4 text-status-safe flex-shrink-0" />
                    <span>{metric}</span>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-white/50">Status</span>
                <span className="text-status-safe font-semibold">{selectedFeature.liveState}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end gap-3">
              <GlassButton variant="secondary" size="sm" onClick={() => setSelectedFeature(null)}>
                Close
              </GlassButton>
              <Link href="/dashboard/live-scan">
                <GlassButton variant="primary" size="sm" icon={<Camera className="w-4 h-4" />}>
                  Test on Live Camera
                </GlassButton>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Architecture */}
      <section id="architecture" className="py-12 px-4 md:px-8 max-w-6xl mx-auto w-full">
        <GlassCard variant="elevated" className="p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <GlassBadge status="neutral" label="ZERO DATA RETENTION" />
            <h2 className="text-2xl font-bold text-white">Privacy First. Processed in Memory.</h2>
            <p className="text-sm text-white/70 leading-relaxed">
              Camera streams and uploaded media stay in transient memory only and are discarded immediately after inspection unless explicit consent is given.
            </p>
            <div className="flex flex-wrap items-center gap-5 text-xs text-white/70 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-status-safe" /> Encrypted in transit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-status-safe" /> On-device inference
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full md:w-auto">
            <Link href="/dashboard/live-scan">
              <GlassButton variant="primary" size="md" className="w-full">
                Launch Live Scan
              </GlassButton>
            </Link>
            <Link href="/dashboard/privacy">
              <GlassButton variant="secondary" size="md" className="w-full">
                Privacy Center
              </GlassButton>
            </Link>
          </div>
        </GlassCard>
      </section>

      <Footer />
    </div>
  )
}
