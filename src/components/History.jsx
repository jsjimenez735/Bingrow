import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

export default function History({ history, onReset }) {
  const [hidden, setHidden] = useState(false)

  return (
    <div className="glass-panel">
      <div className="panel-header">
        <span className="panel-title">Drawn Dares ({history.length})</span>
        <div className="panel-actions">
          <button className="panel-btn" onClick={() => setHidden(h => !h)}>
            {hidden ? 'Show' : 'Hide'}
          </button>
          {history.length > 0 && (
            <button className="panel-btn panel-btn--gold" onClick={onReset}>
              Reset
            </button>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {!hidden && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{ overflow: 'hidden' }}
          >
            {history.length === 0 ? (
              <p className="history-empty">No dares drawn yet.</p>
            ) : (
              <div className="history-list">
                {history.map((d, i) => (
                  <motion.div
                    key={d + i}
                    className="history-item"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * Math.min(i, 5) }}
                  >
                    <span className="history-num">#{history.length - i}</span>
                    {d}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
