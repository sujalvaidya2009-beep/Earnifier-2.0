import { useState, type FormEvent } from 'react'
import { MessageSquareText, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner } from '../components/StatusUI'
import { sendChatMessage } from '../services/api'
import type { SupportedLanguage } from '../types/auth'

interface ChatBubble {
  role: 'user' | 'assistant'
  text: string
}

export function AssistantPage() {
  const { t, i18n } = useTranslation()
  const activeLang = (['en', 'hi', 'mr'].includes(i18n.language)
    ? i18n.language
    : 'en') as SupportedLanguage

  const [messages, setMessages] = useState<ChatBubble[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    const clean = input.trim()
    if (!clean) return
    setError(null)
    setMessages((prev) => [...prev, { role: 'user', text: clean }])
    setInput('')
    setSending(true)
    try {
      const res = await sendChatMessage(clean, activeLang)
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }])
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-1">
        <div className="flex items-center gap-3">
          <MessageSquareText className="h-7 w-7 text-accent-lime" aria-hidden="true" />
          <h1 className="text-3xl font-extrabold text-off-white">{t('pages.assistant.title')}</h1>
        </div>
        <p className="text-sm text-off-white/75">
          {t('pages.assistant.subtitle', { lang: activeLang.toUpperCase() })}
        </p>
      </header>

      <div className="glass-panel flex min-h-[340px] flex-col gap-3 rounded-2xl p-5">
        <div className="flex-1 space-y-3 overflow-y-auto">
          {messages.length === 0 && (
            <p className="text-sm text-off-white/60">{t('pages.assistant.emptyPrompt')}</p>
          )}
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`animate-fade-up max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'ml-auto bg-accent-green font-medium text-bg-dark'
                  : 'bg-bg-dark/80 text-off-white'
              }`}
            >
              {m.text}
            </div>
          ))}
          {sending && (
            <div
              aria-live="polite"
              className="flex w-fit items-center gap-1.5 rounded-2xl bg-bg-dark/80 px-4 py-3"
            >
              <span className="typing-dot h-2 w-2 rounded-full bg-accent-lime" />
              <span
                className="typing-dot h-2 w-2 rounded-full bg-accent-lime"
                style={{ animationDelay: '0.16s' }}
              />
              <span
                className="typing-dot h-2 w-2 rounded-full bg-accent-lime"
                style={{ animationDelay: '0.32s' }}
              />
            </div>
          )}
        </div>

        {error && <AlertBanner variant="error" message={error} />}

        <form onSubmit={handleSend} className="flex gap-2 pt-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            placeholder={t('pages.assistant.inputPlaceholder')}
            className="flex-1 rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-accent-green px-4 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {t('pages.assistant.sendBtn')}
          </button>
        </form>
      </div>
    </div>
  )
}
