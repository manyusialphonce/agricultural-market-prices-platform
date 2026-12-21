'use client'

import * as React from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'

export function ListingGallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = React.useState(0)
  const current = images[active] ?? images[0]

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-muted">
        <Image src={current} alt={title} fill unoptimized sizes="(max-width: 1024px) 100vw, 640px" className="object-cover" />
      </div>
      {images.length > 1 && (
        <ul className="grid grid-cols-4 gap-2">
          {images.map((image, index) => (
            <li key={`${image.slice(-20)}-${index}`}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show photo ${index + 1} of ${images.length}`}
                aria-current={index === active ? 'true' : undefined}
                className={cn(
                  'relative block aspect-[4/3] w-full overflow-hidden rounded-xl border-2 bg-muted transition-colors',
                  index === active ? 'border-primary' : 'border-transparent hover:border-ring/50'
                )}
              >
                <Image src={image} alt="" fill unoptimized className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
