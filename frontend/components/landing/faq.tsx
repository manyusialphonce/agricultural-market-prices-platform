'use client'

import * as React from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

const FAQS = [
  {
    question: 'Where does the price information come from?',
    answer:
      'ShambaPulse compiles wholesale and retail price observations collected at Tanzanian markets. Each record is attributed to a market, a commodity, a price type and a collection date, and carries a review status. Administrators review submissions in the Price Review queue before they are treated as reviewed records.',
  },
  {
    question: 'Is ShambaPulse free to use for farmers?',
    answer:
      'Farmer access to prices, market comparisons, price history and the selling calculator is free. Create an account with your email address and a Tanzanian mobile number, and tell us which crops you grow so your dashboard shows the most relevant markets.',
  },
  {
    question: 'Which markets and commodities are covered?',
    answer:
      'Commodities available in the platform include maize, rice, beans, tomatoes, onions, sesame, sunflower and coffee, priced in TZS for both wholesale and retail trade. The market and commodity registers are maintained by platform administrators as the network grows.',
  },
  {
    question: 'What is the difference between wholesale and retail prices?',
    answer:
      'Wholesale is the price per unit when selling in bulk, typically to traders or millers. Retail is the price when selling smaller quantities directly to consumers. Farmers usually receive wholesale prices unless they sell directly in local markets.',
  },
  {
    question: 'How does the selling returns calculator work?',
    answer:
      'It multiplies your quantity by the market price to get gross revenue, then subtracts transportation, loading and unloading and other selling expenses. The result is an estimate based on the numbers you enter — always confirm the final price with your buyer.',
  },
  {
    question: 'Does ShambaPulse work on my phone?',
    answer:
      'Yes. The interface is built mobile-first for Android smartphones and small screens, and adapts to tablets and desktop computers. Alerts appear in your account notifications, and you can choose which updates you receive from your profile settings.',
  },
]

export function Faq() {
  const [open, setOpen] = React.useState<number | null>(0)

  return (
    <section id="faq" className="scroll-mt-24 bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8 lg:py-20">
        <div className="lg:col-span-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            Frequently asked questions
          </p>
          <h2 className="mt-3 font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground text-balance sm:text-4xl">
            Answers before you start selling
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">
            Everything you need to know about how price records are collected, reviewed and turned
            into selling estimates.
          </p>
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-border rounded-2xl border border-border bg-card">
            {FAQS.map((faq, index) => {
              const isOpen = open === index
              return (
                <div key={faq.question}>
                  <h3>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : index)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${index}`}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
                    >
                      <span className="font-display text-[15px] leading-snug font-bold text-foreground">
                        {faq.question}
                      </span>
                      <span
                        className={cn(
                          'inline-flex size-7 shrink-0 items-center justify-center rounded-full transition-colors',
                          isOpen ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        )}
                        aria-hidden="true"
                      >
                        {isOpen ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`faq-panel-${index}`}
                    hidden={!isOpen}
                    className="px-5 pb-5 pr-14 text-sm leading-relaxed text-muted-foreground"
                  >
                    {faq.answer}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
