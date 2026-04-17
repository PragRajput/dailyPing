import { useEffect, useState } from 'react'

const MESSAGES = [
  'Reading your activity logs…',
  'Crunching your coding stats…',
  'Aggregating project data…',
  'Almost there…',
]

export function Loader() {
  const [msgIndex, setMsgIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const msgTimer = setInterval(() => {
      setMsgIndex((i) => (i + 1) % MESSAGES.length)
    }, 900)

    const progTimer = setInterval(() => {
      setProgress((p) => Math.min(p + Math.random() * 18, 92))
    }, 300)

    return () => {
      clearInterval(msgTimer)
      clearInterval(progTimer)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{ background: 'radial-gradient(ellipse at center, #13162080 0%, #0f1117 70%)' }}
    >
      {/* Backdrop blur overlay */}
      <div className="absolute inset-0 backdrop-blur-[1px]" />

      {/* Content */}
      <div className="relative flex flex-col items-center gap-8">

        {/* Orbital rings */}
        <div className="relative w-28 h-28 flex items-center justify-center">
          {/* Outer glow ring */}
          <div className="absolute inset-0 rounded-full"
            style={{
              background: 'conic-gradient(from 0deg, transparent 70%, #6c63ff)',
              animation: 'spin 2s linear infinite',
              filter: 'blur(2px)',
              opacity: 0.6,
            }}
          />
          {/* Outer solid ring */}
          <div className="absolute inset-0 rounded-full border border-accent/20" />
          <div className="absolute inset-0 rounded-full"
            style={{
              background: 'conic-gradient(from 180deg, transparent 75%, #6c63ff 100%)',
              WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), white calc(100% - 2px))',
              mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), white calc(100% - 2px))',
              animation: 'spin 2s linear infinite',
            }}
          />

          {/* Middle ring */}
          <div className="absolute inset-4 rounded-full"
            style={{
              background: 'conic-gradient(from 90deg, transparent 60%, #22c55e 100%)',
              WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), white calc(100% - 2px))',
              mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), white calc(100% - 2px))',
              animation: 'spin 1.4s linear infinite reverse',
            }}
          />
          <div className="absolute inset-4 rounded-full border border-green-500/15" />

          {/* Inner ring */}
          <div className="absolute inset-8 rounded-full"
            style={{
              background: 'conic-gradient(from 270deg, transparent 50%, #f59e0b 100%)',
              WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), white calc(100% - 2px))',
              mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), white calc(100% - 2px))',
              animation: 'spin 0.9s linear infinite',
            }}
          />

          {/* Center logo */}
          <div className="relative w-10 h-10 rounded-full bg-surface2 border border-border flex items-center justify-center"
            style={{ boxShadow: '0 0 20px rgba(108,99,255,0.4), inset 0 0 10px rgba(108,99,255,0.1)' }}
          >
            <span className="text-lg" style={{ filter: 'drop-shadow(0 0 6px #6c63ff)' }}>⚡</span>
          </div>

          {/* Orbiting dot 1 */}
          <div className="absolute inset-0"
            style={{ animation: 'spin 2s linear infinite' }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-accent"
              style={{ boxShadow: '0 0 8px #6c63ff' }}
            />
          </div>

          {/* Orbiting dot 2 */}
          <div className="absolute inset-4"
            style={{ animation: 'spin 1.4s linear infinite reverse' }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-green-400"
              style={{ boxShadow: '0 0 6px #22c55e' }}
            />
          </div>
        </div>

        {/* Equalizer bars */}
        <div className="flex items-end gap-1" style={{ height: 28 }}>
          {[0.6, 1, 0.7, 1, 0.5, 0.8, 0.4, 0.9, 0.6, 1, 0.7, 0.5].map((h, i) => (
            <div
              key={i}
              className="w-1 rounded-full"
              style={{
                height: `${h * 100}%`,
                background: `hsl(${240 + i * 8}, 70%, 65%)`,
                animation: `barBounce ${0.6 + (i % 3) * 0.2}s ease-in-out infinite`,
                animationDelay: `${i * 60}ms`,
                opacity: 0.8,
              }}
            />
          ))}
        </div>

        {/* Brand + message */}
        <div className="text-center space-y-1">
          <div className="text-base font-bold text-text-base tracking-wide">
            daily<span className="text-accent-light">Ping</span>
          </div>
          <div
            key={msgIndex}
            className="text-xs text-muted animate-fade-in"
            style={{ minWidth: 200 }}
          >
            {MESSAGES[msgIndex]}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-48 h-0.5 bg-surface2 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #6c63ff, #22c55e)',
              boxShadow: '0 0 8px rgba(108,99,255,0.6)',
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes barBounce {
          0%, 100% { transform: scaleY(0.4); opacity: 0.5; }
          50% { transform: scaleY(1); opacity: 1; }
        }
      `}</style>
    </div>
  )
}
