import { useEffect, useRef, useState, useCallback } from 'react'
import { useStore, type Spark } from './store'

interface TooltipState {
  x: number
  y: number
  text: string
  meta: string
}

export default function Field() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sparks = useStore((s) => s.sparks)
  const selectedId = useStore((s) => s.selectedId)
  const select = useStore((s) => s.select)
  const brightness = useStore((s) => s.brightness)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const positions = useRef<Map<string, { x: number; y: number }>>(new Map())
  const animRef = useRef(0)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    const w = rect.width
    const h = rect.height
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    ctx.clearRect(0, 0, w, h)

    const now = Date.now()
    const sparkList = useStore.getState().sparks
    const bright = useStore.getState().brightness
    const sel = useStore.getState().selectedId

    ctx.lineWidth = 1
    for (const sp of sparkList) {
      const px = sp.x * w
      const py = sp.y * h
      positions.current.set(sp.id, { x: px, y: py })
      const b = bright(sp, now)
      for (const lid of sp.linkedIds) {
        if (lid < sp.id) continue
        const other = sparkList.find((x) => x.id === lid)
        if (!other) continue
        const ox = other.x * w
        const oy = other.y * h
        const ob = bright(other, now)
        const alpha = Math.min(b, ob) * 0.35
        ctx.strokeStyle = `rgba(201, 168, 124, ${alpha})`
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(ox, oy)
        ctx.stroke()
      }
    }

    for (const sp of sparkList) {
      const px = sp.x * w
      const py = sp.y * h
      const b = bright(sp, now)
      const isSel = sp.id === sel
      const radius = 3 + b * 7 + (isSel ? 3 : 0)

      const glow = ctx.createRadialGradient(px, py, 0, px, py, radius * 4)
      glow.addColorStop(0, `rgba(240, 230, 208, ${b * 0.45})`)
      glow.addColorStop(0.4, `rgba(201, 168, 124, ${b * 0.18})`)
      glow.addColorStop(1, 'rgba(201, 168, 124, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(px, py, radius * 4, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = `rgba(240, 230, 208, ${0.35 + b * 0.65})`
      ctx.beginPath()
      ctx.arc(px, py, radius, 0, Math.PI * 2)
      ctx.fill()

      if (isSel) {
        ctx.strokeStyle = `rgba(201, 168, 124, ${0.5 + b * 0.5})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(px, py, radius + 5, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
  }, [])

  useEffect(() => {
    const loop = () => {
      draw()
      animRef.current = requestAnimationFrame(loop)
    }
    animRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animRef.current)
  }, [draw, sparks, selectedId])

  useEffect(() => {
    const onResize = () => draw()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [draw])

  const hitTest = (clientX: number, clientY: number): Spark | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const now = Date.now()
    let best: Spark | null = null
    let bestDist = 18
    for (const sp of sparks) {
      const pos = positions.current.get(sp.id)
      if (!pos) continue
      const b = brightness(sp, now)
      const r = 6 + b * 8
      const d = Math.hypot(pos.x - x, pos.y - y)
      if (d < Math.max(bestDist, r + 4)) {
        bestDist = d
        best = sp
      }
    }
    return best
  }

  const onClick = (e: React.MouseEvent) => {
    const hit = hitTest(e.clientX, e.clientY)
    select(hit?.id ?? null)
  }

  const onMove = (e: React.MouseEvent) => {
    const hit = hitTest(e.clientX, e.clientY)
    if (!hit) {
      setTooltip(null)
      return
    }
    const b = brightness(hit)
    setTooltip({
      x: e.clientX,
      y: e.clientY,
      text: hit.text,
      meta: `${Math.round(b * 100)}% · ${hit.linkedIds.length} links`,
    })
  }

  const onLeave = () => setTooltip(null)

  return (
    <div className="field">
      <canvas
        ref={canvasRef}
        className="field-canvas"
        onClick={onClick}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      />
      {sparks.length === 0 && (
        <div className="field-empty">
          <p>The field is dark</p>
          <span>Capture a spark to light the first point</span>
        </div>
      )}
      {tooltip && (
        <div className="tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          <p>{tooltip.text}</p>
          <span>{tooltip.meta}</span>
        </div>
      )}
    </div>
  )
}
