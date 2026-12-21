'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, MessageSquare, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { loadThreadMessages } from '@/app/actions/messages'
import { sendMessage } from '@/app/actions/marketplace'
import { formatTimeAgo, initials } from '@/lib/format'
import type { ConversationRow, MessageRow } from '@/lib/marketplace'
import { cn } from '@/lib/utils'

export function MessagingView({
  conversations,
  initialCounterpartId,
}: {
  conversations: ConversationRow[]
  initialCounterpartId?: string
}) {
  const router = useRouter()
  const [activeId, setActiveId] = React.useState<string | null>(
    initialCounterpartId && conversations.some((c) => c.counterpartId === initialCounterpartId)
      ? initialCounterpartId
      : (conversations[0]?.counterpartId ?? null)
  )
  const [messages, setMessages] = React.useState<MessageRow[]>([])
  const [loading, setLoading] = React.useState(false)
  const [body, setBody] = React.useState('')
  const [sending, setSending] = React.useState(false)
  const bottomRef = React.useRef<HTMLDivElement>(null)

  const active = conversations.find((item) => item.counterpartId === activeId) ?? null

  const refresh = React.useCallback(async (counterpartId: string, quiet = false) => {
    if (!quiet) setLoading(true)
    try {
      const result = await loadThreadMessages(counterpartId)
      if (result.ok) {
        setMessages(result.messages)
      } else if (!quiet) {
        toast.error(result.error)
      }
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (!activeId) return
    void refresh(activeId)
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh(activeId, true)
    }, 12000)
    return () => window.clearInterval(timer)
  }, [activeId, refresh])

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!active) return
    const text = body.trim()
    if (!text) return
    setSending(true)
    try {
      const result = await sendMessage({
        recipientId: active.counterpartId,
        listingId: active.listingId,
        body: text,
      })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setBody('')
      await refresh(active.counterpartId, true)
      router.refresh()
    } catch (error) {
      console.log('[v0] send message failed:', error)
      toast.error('Your message could not be sent. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (conversations.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <span className="mx-auto inline-flex size-11 items-center justify-center rounded-full bg-brand-soft text-primary">
          <MessageSquare className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-3 font-display text-lg font-bold tracking-tight text-foreground">No conversations yet</p>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          Messages you exchange about a listing or an order are kept here so you can keep a record of what was
          agreed. Open any listing and choose &ldquo;Message farmer&rdquo; to start a conversation.
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="rounded-2xl border border-border bg-card p-2">
        <ul className="no-scrollbar flex gap-2 overflow-x-auto lg:max-h-[560px] lg:flex-col lg:overflow-y-auto">
          {conversations.map((item) => {
            const selected = item.counterpartId === activeId
            return (
              <li key={item.threadKey} className="min-w-[220px] lg:min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveId(item.counterpartId)}
                  aria-current={selected ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                    selected ? 'bg-brand-soft' : 'hover:bg-muted'
                  )}
                >
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-[12px] font-bold text-primary-foreground">
                    {initials(item.counterpartName)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-semibold text-foreground">{item.counterpartName}</span>
                      {item.unreadCount > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10.5px] font-semibold text-white tabular-nums">
                          {item.unreadCount}
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[12px] text-muted-foreground">
                      {item.listingTitle ?? (item.counterpartRole === 'farmer' ? 'Farmer' : 'Buyer')}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">{item.lastBody}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex min-h-[480px] flex-col rounded-2xl border border-border bg-card">
        {active && (
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{active.counterpartName}</p>
              <p className="truncate text-[12px] text-muted-foreground">
                {active.counterpartRole === 'farmer' ? 'Farmer' : 'Buyer'}
                {active.listingTitle ? ` · ${active.listingTitle}` : ''}
              </p>
            </div>
            <span className="hidden text-[12px] text-muted-foreground sm:inline">Last message {formatTimeAgo(active.lastAt, new Date())}</span>
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Loading messages…
            </p>
          ) : messages.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No messages in this conversation yet.</p>
          ) : (
            messages.map((item) => (
              <div key={item.id} className={cn('flex', item.mine ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed',
                    item.mine
                      ? 'bg-primary text-primary-foreground rounded-br-md'
                      : 'bg-muted text-foreground rounded-bl-md'
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{item.body}</p>
                  <p className={cn('mt-1 text-[11px]', item.mine ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                    {formatTimeAgo(item.createdAt, new Date())}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="border-t border-border p-3">
          <label htmlFor="message-body" className="sr-only">
            Write a message
          </label>
          <div className="flex items-end gap-2">
            <Textarea
              id="message-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  if ((event.nativeEvent as KeyboardEvent).isComposing || event.keyCode === 229) return
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              rows={2}
              maxLength={1000}
              placeholder="Write a message… (Enter to send, Shift+Enter for a new line)"
              className="min-h-[52px] flex-1 text-sm"
            />
            <Button type="submit" disabled={sending || !body.trim()} className="h-11 rounded-xl px-4">
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Send
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
