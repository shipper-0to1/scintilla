import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

export const HALF_LIVES = [
  { id: '1h', label: '1 hour', ms: 60 * 60 * 1000 },
  { id: '6h', label: '6 hours', ms: 6 * 60 * 60 * 1000 },
  { id: '1d', label: '1 day', ms: 24 * 60 * 60 * 1000 },
  { id: '3d', label: '3 days', ms: 3 * 24 * 60 * 60 * 1000 },
  { id: '1w', label: '1 week', ms: 7 * 24 * 60 * 60 * 1000 },
  { id: '1m', label: '1 month', ms: 30 * 24 * 60 * 60 * 1000 },
] as const

export type HalfLifeId = (typeof HALF_LIVES)[number]['id']

const SparkSchema = z.object({
  id: z.string(),
  text: z.string().min(1).max(2000),
  createdAt: z.number(),
  lastTouchedAt: z.number(),
  halfLifeId: z.string(),
  x: z.number(),
  y: z.number(),
  linkedIds: z.array(z.string()).default([]),
})

export type Spark = z.infer<typeof SparkSchema>

interface ScintillaState {
  sparks: Spark[]
  selectedId: string | null
  select: (id: string | null) => void
  capture: (text: string, halfLifeId: HalfLifeId) => void
  touch: (id: string) => void
  link: (a: string, b: string) => void
  unlink: (a: string, b: string) => void
  remove: (id: string) => void
  brightness: (spark: Spark, now?: number) => number
}

function randomPos() {
  return 0.12 + Math.random() * 0.76
}

function halfLifeMs(id: string): number {
  return HALF_LIVES.find((h) => h.id === id)?.ms ?? HALF_LIVES[2].ms
}

export const useStore = create<ScintillaState>()(
  persist(
    (set, get) => ({
      sparks: [],
      selectedId: null,

      select: (id) => set({ selectedId: id }),

      capture: (text, halfLifeId) => {
        const trimmed = text.trim()
        if (!trimmed) return
        const now = Date.now()
        const spark: Spark = {
          id: crypto.randomUUID(),
          text: trimmed.slice(0, 2000),
          createdAt: now,
          lastTouchedAt: now,
          halfLifeId,
          x: randomPos(),
          y: randomPos(),
          linkedIds: [],
        }
        set((s) => ({ sparks: [...s.sparks, spark], selectedId: spark.id }))
      },

      touch: (id) => {
        const now = Date.now()
        set((s) => ({
          sparks: s.sparks.map((sp) =>
            sp.id === id ? { ...sp, lastTouchedAt: now } : sp,
          ),
        }))
      },

      link: (a, b) => {
        if (a === b) return
        set((s) => ({
          sparks: s.sparks.map((sp) => {
            if (sp.id === a && !sp.linkedIds.includes(b)) {
              return { ...sp, linkedIds: [...sp.linkedIds, b] }
            }
            if (sp.id === b && !sp.linkedIds.includes(a)) {
              return { ...sp, linkedIds: [...sp.linkedIds, a] }
            }
            return sp
          }),
        }))
      },

      unlink: (a, b) => {
        set((s) => ({
          sparks: s.sparks.map((sp) => {
            if (sp.id === a) {
              return { ...sp, linkedIds: sp.linkedIds.filter((x) => x !== b) }
            }
            if (sp.id === b) {
              return { ...sp, linkedIds: sp.linkedIds.filter((x) => x !== a) }
            }
            return sp
          }),
        }))
      },

      remove: (id) => {
        set((s) => ({
          sparks: s.sparks
            .filter((sp) => sp.id !== id)
            .map((sp) => ({
              ...sp,
              linkedIds: sp.linkedIds.filter((x) => x !== id),
            })),
          selectedId: s.selectedId === id ? null : s.selectedId,
        }))
      },

      brightness: (spark, now = Date.now()) => {
        const hl = halfLifeMs(spark.halfLifeId)
        const age = Math.max(0, now - spark.lastTouchedAt)
        const b = Math.pow(0.5, age / hl)
        return Math.max(0.02, Math.min(1, b))
      },
    }),
    {
      name: 'scintilla-v1',
      partialize: (s) => ({ sparks: s.sparks }),
    },
  ),
)

export function formatAge(ms: number): string {
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 48) return `${h}h`
  const d = Math.floor(h / 24)
  if (d < 60) return `${d}d`
  return `${Math.floor(d / 30)}mo`
}
