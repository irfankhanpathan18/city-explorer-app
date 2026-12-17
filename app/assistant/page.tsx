'use client'

import { useState } from 'react'
import { Bot, Loader2, LocateFixed, Send, Sparkles, User } from 'lucide-react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { PlacesGrid } from '@/components/places-grid'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { PlaceItem } from '@/lib/types'
import { toast } from 'sonner'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  mode?: 'gemini' | 'openai' | 'demo'
  city?: string
  places?: PlaceItem[]
}

const EXAMPLE_QUESTIONS = [
  'What are the best places to visit in Pune?',
  'Find affordable restaurants nearby.',
  'Suggest a one-day travel itinerary in Paris.',
  'What are the best tourist attractions in Tokyo?',
  'Find hospitals near my location.',
]

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your Smart City AI Assistant. Ask me about attractions, budget-friendly dining, hospitals near you, transit hubs, or custom 1-day city itineraries.',
    },
  ])
  const [input, setInput] = useState('')
  const [activeCity, setActiveCity] = useState('Pune')
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [isSending, setIsSending] = useState(false)

  const handleEnableLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude })
        toast.success('Location context enabled for nearby questions')
      },
      () => toast.error('Location permission denied')
    )
  }

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim()
    if (!prompt || isSending) return

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
    }
    setMessages((prev) => [...prev, userMsg])
    if (!textOverride) setInput('')
    setIsSending(true)

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          city: activeCity,
          lat: coords?.lat,
          lon: coords?.lon,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Assistant failed to respond')
        return
      }

      if (data.city) setActiveCity(data.city)

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        mode: data.mode,
        city: data.city,
        places: data.places || [],
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch {
      toast.error('Network error contacting AI assistant')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-5xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Contextual Urban Intelligence
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              AI-Powered City Assistant
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Grounded in real OpenStreetMap venues. Automatically enters Demo AI Mode when no
              LLM API key is configured.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Input
              value={activeCity}
              onChange={(e) => setActiveCity(e.target.value)}
              placeholder="Default city..."
              className="w-36 h-9"
            />
            <Button
              type="button"
              size="sm"
              variant={coords ? 'default' : 'outline'}
              onClick={handleEnableLocation}
            >
              <LocateFixed className="w-4 h-4" />
              {coords ? 'GPS Active' : 'Share GPS'}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSending}
              onClick={() => sendMessage(q)}
              className="text-xs px-3 py-1.5 rounded-full border border-border bg-card hover:bg-primary/10 hover:text-primary hover:border-primary/40 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <Card className="p-4 sm:p-6 space-y-6 min-h-[420px] flex flex-col justify-between">
          <div className="space-y-6 max-h-[600px] overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-3xl space-y-4 ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground px-4 py-3 rounded-2xl rounded-tr-sm'
                      : 'bg-muted/50 border border-border/60 px-4 py-3.5 rounded-2xl rounded-tl-sm flex-1'
                  }`}
                >
                  {msg.role === 'assistant' && msg.mode && (
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {msg.mode === 'gemini'
                          ? 'Gemini Live AI'
                          : msg.mode === 'openai'
                            ? 'OpenAI Live'
                            : 'Demo AI Mode (OSM Grounded)'}
                      </Badge>
                      {msg.city && (
                        <span className="text-[11px] text-muted-foreground">
                          City: {msg.city}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="text-sm whitespace-pre-line leading-relaxed">
                    {msg.content}
                  </div>

                  {msg.places && msg.places.length > 0 && (
                    <div className="pt-2">
                      <PlacesGrid places={msg.places} maxItems={3} />
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-secondary text-secondary-foreground flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                Searching live city places and crafting recommendations...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex gap-2 pt-4 border-t border-border/60"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about attractions, affordable dining, hospitals, or 1-day plans..."
              disabled={isSending}
              className="h-11"
            />
            <Button type="submit" disabled={isSending || !input.trim()} className="h-11 px-5">
              <Send className="w-4 h-4" />
              Send
            </Button>
          </form>
        </Card>
      </main>

      <Footer />
    </div>
  )
}
