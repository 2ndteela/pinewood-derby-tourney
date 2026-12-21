import { useContext } from 'react'
import { BracketContext } from './BracketProvider.jsx'

export function useBracket() {
  const context = useContext(BracketContext)
  if (!context) {
    throw new Error('useBracket must be used within a BracketProvider')
  }
  return context
}
