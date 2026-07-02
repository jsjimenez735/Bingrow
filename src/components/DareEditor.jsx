import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function DareEditor({ dares, remaining, onAdd, onRemove, onEdit }) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [editing, setEditing] = useState(null)
  const [editText, setEditText] = useState('')

  function handleAdd(e) {
    e.preventDefault()
    if (!input.trim()) return
    onAdd(input.trim())
    setInput('')
  }

  function startEdit(i) {
    setEditing(i)
    setEditText(dares[i])
  }

  function saveEdit(i) {
    if (editText.trim()) onEdit(i, editText.trim())
    setEditing(null)
  }

  return (
    <div className="glass-panel">
      <div className="panel-header">
        <span className="panel-title">Dare Editor ({dares.length})</span>
        <button className="panel-btn panel-btn--gold" onClick={() => setOpen(o => !o)}>
          {open ? 'Close' : 'Edit'}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{ overflow: 'hidden' }}
          >
            <form className="editor-add-form" onSubmit={handleAdd}>
              <input
                className="editor-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Add a new dare..."
              />
              <button type="submit" className="editor-add-btn">Add</button>
            </form>

            <div className="editor-list">
              {dares.map((d, i) => {
                const available = remaining.includes(d)
                return (
                  <div
                    key={i}
                    className={`editor-item${available ? '' : ' editor-item--used'}`}
                  >
                    {editing === i ? (
                      <>
                        <input
                          className="editor-inline-input"
                          value={editText}
                          onChange={e => setEditText(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') saveEdit(i)
                            if (e.key === 'Escape') setEditing(null)
                          }}
                          autoFocus
                        />
                        <button className="item-btn item-btn--gold" onClick={() => saveEdit(i)}>✓</button>
                        <button className="item-btn" onClick={() => setEditing(null)}>✕</button>
                      </>
                    ) : (
                      <>
                        <span className="editor-item-text">{d}</span>
                        <button className="item-btn item-btn--gold" onClick={() => startEdit(i)}>Edit</button>
                        <button className="item-btn item-btn--red" onClick={() => onRemove(i)}>✕</button>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
