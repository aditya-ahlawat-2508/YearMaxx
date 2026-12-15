import { useRef, useState } from 'react'
import { Modal } from './Modal'
import { getData, setData } from '../lib/store'
import { applyCapture, voiceLeft } from '../lib/actions'
import { parseCapture } from '../lib/voice'
import { monthKey, todayYmd } from '../lib/dates'
import { closeQuickAdd, openPaywall, showToast } from '../lib/ui'
import { useData } from '../lib/store'

// The browser's own speech recognition. Chrome and Safari expose it; Firefox does not.
type Recognition = {
  lang: string
  interimResults: boolean
  onresult: ((e: { results: { 0: { 0: { transcript: string } } } & ArrayLike<{ 0: { transcript: string } }> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type RecognitionCtor = new () => Recognition

const getRecognition = (): RecognitionCtor | null => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const QuickAdd = () => {
  const data = useData()
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const recRef = useRef<Recognition | null>(null)
  const today = todayYmd()
  const left = voiceLeft(data, monthKey(today))
  const Ctor = getRecognition()

  const submit = (input: string, fromVoice: boolean) => {
    const capture = parseCapture(input, today)
    const { data: next, message } = applyCapture(getData(), capture, today, fromVoice)
    setData(next)
    showToast(message)
    if (capture.type !== 'unknown') {
      setText('')
      closeQuickAdd()
    }
  }

  const listen = () => {
    if (!Ctor) return
    if (left === 0) {
      openPaywall('You have used this month\'s voice captures. Upgrading raises the monthly allowance.')
      return
    }
    const rec = new Ctor()
    rec.lang = 'en-IN'
    rec.interimResults = false
    rec.onresult = (e) => {
      const heard = e.results[0][0].transcript
      setText(heard)
      submit(heard, true)
    }
    rec.onerror = () => showToast('Could not hear that. Check microphone permission and try again.')
    rec.onend = () => setListening(false)
    recRef.current = rec
    setListening(true)
    rec.start()
  }

  return (
    <Modal title="Quick add" onClose={closeQuickAdd}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit(text, false)
        }}
        className="stack"
      >
        <input autoFocus className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Spent 300 on lunch, or call mom tomorrow" aria-label="Quick add text" />
        <div className="row">
          <button className="btn" type="submit">Add</button>
          {Ctor && (
            <button type="button" className={`btn ghost ${listening ? 'live' : ''}`} onClick={listening ? () => recRef.current?.stop() : listen}>
              {listening ? 'Listening… tap to stop' : `🎤 Speak (${left} left this month)`}
            </button>
          )}
        </div>
        <p className="muted small">
          Try “spent 450 on lunch”, “earned 5k from freelance”, “saved 2000”, “remind me to send the invoice on friday”.
          {Ctor ? ' Voice uses your browser’s speech recognition, which may send audio to your browser vendor.' : ' Voice is not supported in this browser; typing works the same way.'}
        </p>
      </form>
    </Modal>
  )
}
