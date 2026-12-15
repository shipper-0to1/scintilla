import { useMemo, useState, useEffect } from 'react'
import { Sparkles, Link2, Unlink, Trash2, Hand, X } from 'lucide-react'
import Field from './Field'
import {
  useStore,
  HALF_LIVES,
  formatAge,
  type HalfLifeId,
} from './store'

export default function App() {
  const sparks = useStore((s) => s.sparks)
  const selectedId = useStore((s) => s.selectedId)
  const select = useStore((s) => s.select)
  const capture = useStore((s) => s.capture)
  const touch = useStore((s) => s.touch)
  const link = useStore((s) => s.link)
  const unlink = useStore((s) => s.unlink)
  const remove = useStore((s) => s.remove)
  const brightness = useStore((s) => s.brightness)

  const [text, setText] = useState('')
  const [halfLife, setHalfLife] = useState<HalfLifeId>('1d')
  const [linkMode, setLinkMode] = useState(false)
  const [, setTick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 15_000)
    return () => clearInterval(id)
  }, [])

  const selected = useMemo(
    () => sparks.find((s) => s.id === selectedId) ?? null,
    [sparks, selectedId],
  )

  const dimming = useMemo(() => {
    const now = Date.now()
    return sparks
      .map((s) => ({ spark: s, b: brightness(s, now) }))
      .filter((x) => x.b < 0.35)
      .sort((a, b) => a.b - b.b)
      .slice(0, 8)
  }, [sparks, brightness])

  const alive = useMemo(() => {
    const now = Date.now()
    return sparks.filter((s) => brightness(s, now) > 0.05).length
  }, [sparks, brightness])

  const onCapture = () => {
    if (!text.trim()) return
    capture(text, halfLife)
    setText('')
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      onCapture()
    }
  }

  return (
    <>
      <div className="field-bg" />
      <div className="app">
        <header className="header">
          <div className="brand">
            <h1>Scintilla</h1>
            <span>sparks that fade</span>
          </div>
          <div className="stats">
            <span>
              <strong>{sparks.length}</strong> total
            </span>
            <span>
              <strong>{alive}</strong> alive
            </span>
            <span>
              <strong>{dimming.length}</strong> dimming
            </span>
          </div>
        </header>

        <div className="main">
          <Field />

          <aside className="sidebar">
            <div className="capture">
              <label htmlFor="spark-input">New spark</label>
              <textarea
                id="spark-input"
                placeholder="A thought before it evaporates…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onKeyDown}
                maxLength={2000}
              />
              <div className="capture-actions">
                <div className="half-life">
                  <span>Half-life</span>
                  <select
                    value={halfLife}
                    onChange={(e) => setHalfLife(e.target.value as HalfLifeId)}
                  >
                    {HALF_LIVES.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="btn btn-primary"
                  disabled={!text.trim()}
                  onClick={onCapture}
                >
                  <Sparkles size={14} />
                  Capture
                </button>
              </div>
            </div>

            <div className="detail">
              {!selected ? (
                <div className="detail-empty">
                  Click a spark in the field to inspect it.
                  <br />
                  Touch it to renew its light.
                </div>
              ) : (
                <>
                  <div className="detail-meta">
                    <span>
                      {formatAge(Date.now() - selected.createdAt)} old
                    </span>
                    <span>
                      touched {formatAge(Date.now() - selected.lastTouchedAt)} ago
                    </span>
                    <span>
                      half-life{' '}
                      {HALF_LIVES.find((h) => h.id === selected.halfLifeId)
                        ?.label ?? selected.halfLifeId}
                    </span>
                    <span>{selected.linkedIds.length} links</span>
                  </div>
                  <div className="brightness-bar">
                    <div
                      style={{
                        width: `${Math.round(brightness(selected) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="detail-body">{selected.text}</div>
                  <div className="detail-actions">
                    <button
                      className="btn btn-primary"
                      onClick={() => touch(selected.id)}
                      title="Renew brightness"
                    >
                      <Hand size={14} />
                      Touch
                    </button>
                    <button
                      className="btn btn-ghost"
                      onClick={() => setLinkMode(true)}
                    >
                      <Link2 size={14} />
                      Link
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => {
                        if (confirm('Let this spark go?')) remove(selected.id)
                      }}
                    >
                      <Trash2 size={14} />
                      Release
                    </button>
                  </div>
                  {selected.linkedIds.length > 0 && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <div
                        style={{
                          fontSize: '0.7rem',
                          color: 'var(--text-faint)',
                          marginBottom: '0.35rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                        }}
                      >
                        Linked
                      </div>
                      {selected.linkedIds.map((lid) => {
                        const other = sparks.find((s) => s.id === lid)
                        if (!other) return null
                        return (
                          <div
                            key={lid}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              fontSize: '0.8rem',
                              color: 'var(--text-dim)',
                              padding: '0.2rem 0',
                            }}
                          >
                            <button
                              className="btn btn-ghost"
                              style={{ padding: '0.15rem 0.4rem', flex: 1, textAlign: 'left' }}
                              onClick={() => select(lid)}
                            >
                              {other.text.slice(0, 48)}
                              {other.text.length > 48 ? '…' : ''}
                            </button>
                            <button
                              className="btn btn-ghost"
                              title="Unlink"
                              onClick={() => unlink(selected.id, lid)}
                            >
                              <Unlink size={12} />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {dimming.length > 0 && (
              <div className="dimming">
                <h3>Fading soon</h3>
                {dimming.map(({ spark, b }) => (
                  <div
                    key={spark.id}
                    className="dimming-item"
                    onClick={() => select(spark.id)}
                  >
                    <div
                      className="dimming-dot"
                      style={{ opacity: Math.max(0.15, b) }}
                    />
                    <span>
                      {spark.text.slice(0, 40)}
                      {spark.text.length > 40 ? '…' : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>

        <footer className="footer">
          <span>Local-first · nothing leaves this browser</span>
          <span>⌘/Ctrl + Enter to capture</span>
        </footer>
      </div>

      {linkMode && selected && (
        <div className="overlay" onClick={() => setLinkMode(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>Link to another spark</h2>
              <button className="btn btn-ghost" onClick={() => setLinkMode(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
              Connected sparks share residual light in the field.
            </p>
            <div className="modal-list">
              {sparks
                .filter((s) => s.id !== selected.id)
                .map((s) => {
                  const isLinked = selected.linkedIds.includes(s.id)
                  return (
                    <button
                      key={s.id}
                      className={isLinked ? 'linked' : ''}
                      onClick={() => {
                        if (isLinked) unlink(selected.id, s.id)
                        else link(selected.id, s.id)
                      }}
                    >
                      {isLinked ? '✓ ' : ''}
                      {s.text.slice(0, 80)}
                      {s.text.length > 80 ? '…' : ''}
                    </button>
                  )
                })}
              {sparks.length < 2 && (
                <p style={{ color: 'var(--text-faint)', fontSize: '0.85rem' }}>
                  Capture more sparks to create links.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
