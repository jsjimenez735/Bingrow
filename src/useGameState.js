import { useState, useEffect } from 'react'
import { DEFAULT_DARES } from './defaultDares'

const STORAGE_KEYS = {
  dares: 'bingrow_dares',
  remaining: 'bingrow_remaining',
  history: 'bingrow_history',
}

function load(key, fallback) {
  try {
    const val = localStorage.getItem(key)
    return val ? JSON.parse(val) : fallback
  } catch {
    return fallback
  }
}

export function useGameState() {
  const [dares, setDares] = useState(() => load(STORAGE_KEYS.dares, DEFAULT_DARES))
  const [remaining, setRemaining] = useState(() => load(STORAGE_KEYS.remaining, null))
  const [history, setHistory] = useState(() => load(STORAGE_KEYS.history, []))

  // On first load, sync remaining to dares if null
  useEffect(() => {
    if (remaining === null) {
      setRemaining([...dares])
    }
  }, [])

  useEffect(() => { localStorage.setItem(STORAGE_KEYS.dares, JSON.stringify(dares)) }, [dares])
  useEffect(() => { if (remaining !== null) localStorage.setItem(STORAGE_KEYS.remaining, JSON.stringify(remaining)) }, [remaining])
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history)) }, [history])

  function drawDare() {
    if (!remaining || remaining.length === 0) return null
    const idx = Math.floor(Math.random() * remaining.length)
    const dare = remaining[idx]
    setRemaining(prev => prev.filter((_, i) => i !== idx))
    setHistory(prev => [dare, ...prev])
    return dare
  }

  function reset() {
    setRemaining([...dares])
    setHistory([])
  }

  function addDare(text) {
    const trimmed = text.trim()
    if (!trimmed) return
    setDares(prev => [...prev, trimmed])
    setRemaining(prev => [...(prev || []), trimmed])
  }

  function removeDare(index) {
    const removed = dares[index]
    setDares(prev => prev.filter((_, i) => i !== index))
    setRemaining(prev => (prev || []).filter(d => d !== removed))
  }

  function editDare(index, newText) {
    const old = dares[index]
    const updated = dares.map((d, i) => i === index ? newText : d)
    setDares(updated)
    setRemaining(prev => (prev || []).map(d => d === old ? newText : d))
  }

  return { dares, remaining: remaining || [], history, drawDare, reset, addDare, removeDare, editDare }
}
