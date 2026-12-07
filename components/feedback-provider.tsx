'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'

type Kind = 'success' | 'error'
type Feedback = { kind: Kind; title: string; message: string }
type FeedbackApi = {
  success: (message: string, title?: string) => void
  error: (message: string, title?: string) => void
  close: () => void
}

const FeedbackContext = createContext<FeedbackApi | null>(null)

const SUCCESS_AUTO_CLOSE_MS = 3500

export function useFeedback() {
  const context = useContext(FeedbackContext)
  if (!context) throw new Error('useFeedback tem de ser usado dentro de <FeedbackProvider>.')
  return context
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const close = useCallback(() => setFeedback(null), [])
  const success = useCallback((message: string, title = 'Concluído') => setFeedback({ kind: 'success', title, message }), [])
  const error = useCallback((message: string, title = 'Algo correu mal') => setFeedback({ kind: 'error', title, message }), [])
  const api = useMemo(() => ({ success, error, close }), [success, error, close])

  return (
    <FeedbackContext.Provider value={api}>
      {children}
      {feedback && <FeedbackDialog feedback={feedback} onClose={close} />}
    </FeedbackContext.Provider>
  )
}

function FeedbackDialog({ feedback, onClose }: { feedback: Feedback; onClose: () => void }) {
  const isError = feedback.kind === 'error'
  // Aviso curto, sem bloquear a página: o sucesso fecha sozinho; o erro fica mais tempo para dar para ler.
  useEffect(() => {
    const timer = window.setTimeout(onClose, isError ? 7000 : SUCCESS_AUTO_CLOSE_MS)
    return () => window.clearTimeout(timer)
  }, [isError, onClose, feedback])
  return (
    <div className="tw-toasts" aria-live={isError ? 'assertive' : 'polite'}>
      <div className="tw-toast" data-kind={feedback.kind} role={isError ? 'alert' : 'status'}>
        {isError ? <CircleAlert size={20} aria-hidden /> : <CircleCheck size={20} aria-hidden />}
        <span><b>{feedback.title}</b>{feedback.message}</span>
        <button type="button" onClick={onClose} aria-label="Fechar aviso">Ok</button>
      </div>
    </div>
  )
}
