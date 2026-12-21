import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../state/store'
import { storageEstimate } from '../storage/db'
import { resetAllData } from '../storage/artworks'
import TopBar from '../ui/TopBar'
import { Icon } from '../ui/icons'
import type { PbnMatchMode, Settings } from '../types'

// ---------- helpers ----------

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty']

export function numberToWords(n: number): string {
  if (n >= 10 && n < 20) return TEENS[n - 10]
  const tens = Math.floor(n / 10)
  const ones = n % 10
  if (ones === 0) return TENS[tens]
  return `${TENS[tens]}-${ONES[ones]}`
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeChallenge() {
  const target = 13 + Math.floor(Math.random() * 47) // 13–59
  const options = new Set<number>([target])
  while (options.size < 4) options.add(13 + Math.floor(Math.random() * 47))
  return { target, options: shuffle([...options]) }
}

const HAIRLINE = '1.5px solid rgba(38, 32, 59, 0.14)'

// ---------- gate ----------

function ParentGate({ onPass }: { onPass: () => void }) {
  const [challenge, setChallenge] = useState(makeChallenge)
  const [failures, setFailures] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (lockedUntil <= Date.now()) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [lockedUntil])

  const locked = lockedUntil > now

  const pick = (n: number) => {
    if (locked) return
    if (n === challenge.target) {
      onPass()
    } else {
      const f = failures + 1
      setFailures(f)
      setChallenge(makeChallenge())
      if (f >= 3) {
        setLockedUntil(Date.now() + 30000)
        setFailures(0)
      }
    }
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26, padding: 20 }}>
      <span aria-hidden="true" style={{ color: 'var(--ink-faint)' }}>
        <Icon name="lock" size={40} />
      </span>
      {locked ? (
        <div className="cp-display" style={{ fontSize: 22, textAlign: 'center' }}>
          Locked — try again in {Math.ceil((lockedUntil - now) / 1000)}s
        </div>
      ) : (
        <>
          <div className="cp-label">For grown-ups</div>
          <div className="cp-display" style={{ fontSize: 26, textAlign: 'center' }}>
            Tap the number <em>{numberToWords(challenge.target)}</em>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            {challenge.options.map((n) => (
              <button
                key={n}
                className="kid-btn cp-display"
                onClick={() => pick(n)}
                style={{ width: 84, height: 64, borderRadius: 'var(--radius)', fontSize: 26 }}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ---------- settings rows ----------

function ToggleRow({
  label,
  value,
  onChange,
  last,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
  last?: boolean
}) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        minHeight: 52,
        gap: 12,
        padding: '6px 0',
        borderBottom: last ? 'none' : HAIRLINE,
      }}
    >
      <span style={{ flex: 1, fontSize: 16 }}>{label}</span>
      <button
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        style={{
          width: 60,
          height: 34,
          borderRadius: 17,
          border: 'var(--line-w) solid var(--ink)',
          background: value ? 'var(--accent)' : 'var(--paper)',
          position: 'relative',
          transition: 'background 0.15s',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: value ? 28 : 2,
            width: 25,
            height: 25,
            borderRadius: '50%',
            background: value ? 'var(--paper)' : 'var(--ink-faint)',
            transition: 'left 0.15s, background 0.15s',
          }}
        />
      </button>
    </label>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="cp-card" style={{ padding: '16px 20px', marginBottom: 18 }}>
      <h2 className="cp-label" style={{ marginBottom: 10 }}>
        {title}
      </h2>
      {children}
    </section>
  )
}

// ---------- main ----------

export default function ParentCorner() {
  const settings = useApp((s) => s.settings)
  const updateSetting = useApp((s) => s.updateSetting)
  const [passed, setPassed] = useState(false)
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null)
  const [confirmReset, setConfirmReset] = useState(0)
  const standalone =
    (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches) ||
    Boolean((navigator as unknown as { standalone?: boolean }).standalone)

  useEffect(() => {
    if (passed) void storageEstimate().then(setStorage)
  }, [passed])

  const toggles: { key: keyof Settings; label: string }[] = useMemo(
    () => [
      { key: 'sounds', label: 'Sounds' },
      { key: 'leftHanded', label: 'Left-handed layout' },
      { key: 'pencilOnly', label: 'Pencil-only drawing (fingers still tap buttons)' },
      { key: 'showOutOfSeason', label: 'Show out-of-season holiday themes' },
      { key: 'stayInLines', label: '"Stay in the lines" on by default' },
      { key: 'photoMagicEnabled', label: 'Photo Magic (photo to coloring page)' },
      { key: 'keepPhoto', label: 'Keep a small photo copy for the reveal' },
    ],
    [],
  )

  if (!passed) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <TopBar title="Parent corner" />
        <ParentGate onPass={() => setPassed(true)} />
      </div>
    )
  }

  const pct = storage && storage.quota > 0 ? Math.round((storage.usage / storage.quota) * 100) : null

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Parent corner" />
      <div className="scroll-y" style={{ flex: 1, padding: '6px 20px 32px', maxWidth: 680, width: '100%', margin: '0 auto' }}>
        <Section title="Settings">
          {toggles.map(({ key, label }, i) => (
            <ToggleRow
              key={key}
              label={label}
              value={settings[key] as boolean}
              onChange={(v) => updateSetting(key, v as never)}
              last={i === toggles.length - 1}
            />
          ))}
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: HAIRLINE }}>
            <div style={{ fontSize: 16, marginBottom: 8 }}>Paint-by-numbers matching</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['gentle', 'strict', 'free'] as PbnMatchMode[]).map((m) => (
                <button
                  key={m}
                  className={`cp-chip${settings.pbnMatchMode === m ? ' selected' : ''}`}
                  aria-pressed={settings.pbnMatchMode === m}
                  onClick={() => updateSetting('pbnMatchMode', m)}
                  style={{ flex: 1, justifyContent: 'center', textTransform: 'capitalize' }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Install on this iPad">
          {standalone ? (
            <div style={{ fontSize: 16 }}>Installed — you're using the Home Screen app.</div>
          ) : (
            <ol style={{ fontSize: 16, lineHeight: 1.9, paddingLeft: 22 }}>
              <li>
                Tap the <strong>Share</strong> button in Safari's toolbar
              </li>
              <li>
                Scroll and tap <strong>Add to Home Screen</strong>
              </li>
              <li>
                Tap <strong>Add</strong> — Color Parade opens full screen and works offline
              </li>
            </ol>
          )}
        </Section>

        <Section title="Storage">
          {storage ? (
            <>
              <div
                style={{
                  height: 14,
                  borderRadius: 7,
                  border: '1.5px solid var(--ink)',
                  background: 'var(--ground)',
                  overflow: 'hidden',
                  margin: '6px 0',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, pct ?? 0)}%`,
                    height: '100%',
                    background: (pct ?? 0) >= 80 ? '#E8453C' : 'var(--accent)',
                  }}
                />
              </div>
              <div style={{ fontSize: 15, color: 'var(--ink-soft)' }}>
                {(storage.usage / 1048576).toFixed(1)} MB used
                {storage.quota > 0 && ` of ${(storage.quota / 1048576).toFixed(0)} MB available`}
                {(pct ?? 0) >= 80 && ' — getting full. Consider deleting old art.'}
              </div>
            </>
          ) : (
            <div style={{ fontSize: 15, color: 'var(--ink-soft)' }}>Storage info not available.</div>
          )}
        </Section>

        <Section title="Privacy">
          <p style={{ fontSize: 16, lineHeight: 1.6 }}>
            Color Parade collects <strong>nothing</strong>. No accounts, no names, no emails, no tracking, no ads, no
            third-party services. Artwork, settings, and Photo Magic photos stay in this iPad's browser storage and
            never leave the device. Photos are stripped of location data the moment they're imported.
          </p>
        </Section>

        <Section title="Reset">
          {confirmReset === 0 && (
            <button
              className="cp-chip"
              onClick={() => setConfirmReset(1)}
              style={{ color: '#B91C1C', borderColor: '#B91C1C' }}
            >
              Delete all art and settings…
            </button>
          )}
          {confirmReset === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 15 }}>
                This permanently deletes every saved artwork, photo page, and setting. Are you sure?
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="cp-chip"
                  onClick={() => {
                    void resetAllData().then(() => location.reload())
                  }}
                  style={{ background: '#E8453C', color: '#fff', borderColor: 'var(--ink)' }}
                >
                  Yes, delete everything
                </button>
                <button className="cp-chip" onClick={() => setConfirmReset(0)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </Section>

        <div className="cp-label" style={{ textAlign: 'center', fontSize: 11 }}>
          Color Parade v1.0
        </div>
      </div>
    </div>
  )
}
