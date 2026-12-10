import { useEffect } from 'react'
import jadeUrl from '../assets/icons/stellar-jade.png'
import specialPassUrl from '../assets/icons/special-pass.png'
import standardPassUrl from '../assets/icons/standard-pass.png'
// ---------------------------------------------------------------
// Small building blocks reused on every page.
// ---------------------------------------------------------------

// A number box with − and + buttons on each side.
export function NumberField({ label, value, onChange, step = 1, min = 0, max, suffix, id }) {
  const set = (v) => {
    let n = Math.floor(Number(v) || 0)
    if (n < min) n = min
    if (max !== undefined && n > max) n = max
    onChange(n)
  }
  return (
    <div>
      {label && (
        <label className="label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="flex items-stretch gap-1.5">
        <button
          type="button"
          className="btn-ghost btn w-11 shrink-0 px-0 text-lg"
          onClick={() => set(value - step)}
          aria-label={`Decrease ${label ?? ''}`}
        >
          −
        </button>
        <div className="relative flex-1">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            className="input text-center font-display text-lg font-semibold tabular-nums"
            value={value}
            min={min}
            max={max}
            onChange={(e) => set(e.target.value)}
            onFocus={(e) => e.target.select()}
          />
          {suffix && (
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-slate-500">
              {suffix}
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn-ghost btn w-11 shrink-0 px-0 text-lg"
          onClick={() => set(value + step)}
          aria-label={`Increase ${label ?? ''}`}
        >
          +
        </button>
      </div>
    </div>
  )
}

// On / off switch.
export function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.03] p-3.5 transition hover:border-white/10">
      <span>
        <span className="block text-sm font-medium text-slate-100">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-slate-400">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-jade' : 'bg-space-600'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </label>
  )
}

const BAR_COLORS = {
  jade: 'from-jade-soft to-jade',
  blossom: 'from-[#ffd3ec] to-blossom',
  glow: 'from-[#fff3cf] to-glow',
  mint: 'from-[#c8ffe9] to-mint',
  rose: 'from-[#ffc2d0] to-rose',
}

// A horizontal bar showing progress from 0 to max.
// `marker` draws a small tick, e.g. where soft pity starts.
export function ProgressBar({ value, max, color = 'jade', marker, height = 'h-2.5' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`relative w-full overflow-hidden rounded-full bg-space-950/80 ring-1 ring-white/5 ${height}`}>
      <div
        className={`h-full rounded-full bg-gradient-to-r ${BAR_COLORS[color]} transition-all duration-500`}
        style={{ width: `${pct}%` }}
      />
      {marker !== undefined && (
        <div
          className="absolute top-0 h-full w-0.5 bg-white/60"
          style={{ left: `${(marker / max) * 100}%` }}
          title="Soft pity starts here"
        />
      )}
    </div>
  )
}

// Big number with a small label above it.
export function Stat({ label, value, sub, accent = 'text-white', icon }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
        {icon}
        {label}
      </div>
      <div className={`mt-1 font-display text-3xl font-bold tabular-nums ${accent}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{sub}</div>}
    </div>
  )
}

// Title row at the top of each page.
export function PageHeader({ eyebrow, title, children }) {
  return (
    <header className="mb-6 sm:mb-8">
      <div className="text-xs font-semibold tracking-[0.25em] text-jade/80 uppercase">{eyebrow}</div>
      <h1 className="heading mt-1 text-3xl sm:text-4xl">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-slate-400">{children}</p>}
    </header>
  )
}

// A small "are you sure?" box over the page.
// Escape or clicking outside counts as Cancel.
export function ConfirmDialog({ title, message, confirmLabel = 'Leave', cancelLabel = 'Stay', onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-space-950/70 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="panel panel-glow fade-in w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-glow/15 text-lg text-glow ring-1 ring-glow/40">
            !
          </span>
          <div>
            <h2 id="confirm-title" className="heading text-lg">
              {title}
            </h2>
            <p id="confirm-message" className="mt-1 text-sm text-slate-300">
              {message}
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-danger btn" onClick={onConfirm}>
            {confirmLabel}
          </button>
          {/* autoFocus: Enter keeps you on the page, the safe choice */}
          <button className="btn-jade btn" onClick={onCancel} autoFocus>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// Four-point star icon used as decoration.
export function StarIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z" />
    </svg>
  )
}

// Simple pass icon (a ticket shape) in a given colour.
// Star Rail Pass icons (made for Pity Planner).
// kind 'special' = limited banners, 'standard' = standard banner.
export function PassIcon({ className = 'h-5 w-5', kind = 'special' }) {
  return (
    <img
      src={kind === 'standard' ? standardPassUrl : specialPassUrl}
      alt=""
      aria-hidden="true"
      draggable="false"
      className={`object-contain ${className}`}
    />
  )
}

// Faceted gem shape (original drawing inspired by Stellar Jade's colours).
// Drawn in a 100x100 box so it can be reused at any size.
function GemShape({ id }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-body`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#eafaff" />
          <stop offset="0.35" stopColor="#8fd3ff" />
          <stop offset="0.7" stopColor="#c7b8ff" />
          <stop offset="1" stopColor="#ff9fd6" />
        </linearGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe49a" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      {/* outer gem */}
      <path d="M50 8 78 30 70 80 50 94 30 80 22 30Z" fill={`url(#${id}-body)`} stroke={`url(#${id}-edge)`} strokeWidth="2.5" strokeLinejoin="round" />
      {/* facets */}
      <path d="M50 8 50 94 M22 30 50 44 78 30 M30 80 50 44 70 80" fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M50 8 22 30 50 44Z" fill="#ffffff" fillOpacity=".45" />
      <path d="M50 44 70 80 78 30Z" fill="#ff9fd6" fillOpacity=".35" />
      <path d="M50 44 30 80 50 94Z" fill="#4f7bff" fillOpacity=".25" />
      {/* sparkle */}
      <path d="M36 22 38 28 44 30 38 32 36 38 34 32 28 30 34 28Z" fill="#fffbe8" />
    </>
  )
}

// Small gem icon used next to Stellar Jade amounts.
export function JadeIcon({ className = 'h-5 w-5' }) {
  return <img src={jadeUrl} alt="" aria-hidden="true" draggable="false" className={`object-contain ${className}`} />
}

// Site logo: the gem inside a circle filled with jade colours.
export function JadeLogo({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="logo-bg" cx="30%" cy="25%" r="85%">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.3" stopColor="#8fd3ff" />
          <stop offset="0.7" stopColor="#b99cff" />
          <stop offset="1" stopColor="#ff8fcf" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#logo-bg)" />
      <circle cx="50" cy="50" r="46.5" fill="none" stroke="#ffffff" strokeOpacity=".6" strokeWidth="2" />
      {/* soft shadow so the gem stands out from the background */}
      <path d="M50 14 72 31 66 71 50 82 34 71 28 31Z" transform="translate(1.5 3)" fill="#2a1f66" fillOpacity=".35" />
      <g transform="translate(11 7) scale(.78)">
        <GemShape id="jade-logo" />
      </g>
    </svg>
  )
}
