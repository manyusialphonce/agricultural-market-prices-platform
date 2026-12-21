'use client'

import * as React from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ImagePlus, Loader2, Save, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/auth/password-input'
import { COMMODITIES, REGIONS, getCommodity, getRegion } from '@/lib/data'
import { createListing, updateListing, type ListingInput } from '@/app/actions/marketplace'
import { formatTZS } from '@/lib/format'

const UNITS = [
  'kg',
  '25 kg bag',
  '50 kg bag',
  '60 kg bag',
  '90 kg bag',
  '100 kg bag',
  '20 kg crate',
  'crate',
  'bucket',
  'litre',
  'piece',
]
const MAX_IMAGES = 4
const MAX_IMAGE_CHARS = 700_000

type FormState = {
  commodityId: string
  title: string
  description: string
  quantity: string
  unit: string
  pricePerUnit: string
  minOrderQty: string
  regionId: string
  district: string
  location: string
  images: string[]
}

export type ListingFormInitial = {
  id: string
  commodityId: string
  title: string
  description: string
  quantity: number
  unit: string
  pricePerUnit: number
  minOrderQty: number
  regionId: string
  district: string
  location: string | null
  images: string[]
}

async function shrinkImage(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Only PNG, JPG or WebP images can be uploaded.')
  }
  if (file.size > 8 * 1024 * 1024) throw new Error('Each photo must be smaller than 8 MB.')

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('We could not read that photo.'))
    reader.readAsDataURL(file)
  })

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new window.Image()
    element.crossOrigin = 'anonymous'
    element.onload = () => resolve(element)
    element.onerror = () => reject(new Error('We could not open that photo.'))
    element.src = dataUrl
  })

  const maxEdge = 1000
  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not process that photo.')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)

  for (const quality of [0.78, 0.68, 0.58, 0.48]) {
    const output = canvas.toDataURL('image/jpeg', quality)
    if (output.length <= MAX_IMAGE_CHARS) return output
  }
  throw new Error('That photo is still too large after resizing. Try a smaller image.')
}

export function ListingForm({ initial }: { initial?: ListingFormInitial }) {
  const router = useRouter()
  const editing = Boolean(initial)
  const [form, setForm] = React.useState<FormState>(() => ({
    commodityId: initial?.commodityId ?? 'maize',
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    quantity: initial ? String(initial.quantity) : '',
    unit: initial?.unit ?? getCommodity('maize')?.unit ?? '90 kg bag',
    pricePerUnit: initial ? String(initial.pricePerUnit) : '',
    minOrderQty: initial ? String(initial.minOrderQty) : '1',
    regionId: initial?.regionId ?? '',
    district: initial?.district ?? '',
    location: initial?.location ?? '',
    images: initial?.images.slice(0, MAX_IMAGES) ?? [],
  }))
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [uploading, setUploading] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const commodity = getCommodity(form.commodityId)
  const region = form.regionId ? getRegion(form.regionId) : undefined
  const marketPrice = commodity?.basePrice

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key] || errors.form) setErrors((prev) => ({ ...prev, [key]: '', form: '' }))
  }

  function addStockPhotos() {
    const stock = COMMODITIES.map((item) => item.image).filter((url) => !form.images.includes(url))
    if (stock.length === 0) {
      toast.info('Commodity photos are already in your gallery.')
      return
    }
    setForm((prev) => ({ ...prev, images: [...prev.images, ...stock].slice(0, MAX_IMAGES) }))
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      const room = MAX_IMAGES - form.images.length
      if (room <= 0) {
        toast.error(`You can attach up to ${MAX_IMAGES} photos.`)
        return
      }
      const accepted: string[] = []
      for (const file of Array.from(files).slice(0, room)) {
        try {
          accepted.push(await shrinkImage(file))
        } catch (error) {
          toast.error(error instanceof Error ? error.message : 'That photo could not be added.')
        }
      }
      if (accepted.length > 0) {
        setForm((prev) => ({ ...prev, images: [...prev.images, ...accepted].slice(0, MAX_IMAGES) }))
        setErrors((prev) => ({ ...prev, images: '' }))
        toast.success(`${accepted.length} photo${accepted.length > 1 ? 's' : ''} added`)
      }
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function removeImage(index: number) {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!form.title.trim() || form.title.trim().length < 5) next.title = 'Use a descriptive title of at least 5 characters.'
    if (form.description.trim().length < 20) next.description = 'Describe the produce, quality and packaging (20+ characters).'
    if (!(Number(form.quantity) > 0)) next.quantity = 'Enter the quantity available.'
    if (!(Number(form.pricePerUnit) > 0)) next.pricePerUnit = 'Enter your asking price per unit.'
    if (!(Number(form.minOrderQty) > 0)) next.minOrderQty = 'Enter the minimum order quantity.'
    if (!form.regionId) next.regionId = 'Select a region.'
    if (!form.district) next.district = 'Select a district.'
    if (form.images.length === 0) next.images = 'Add at least one product photo.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const payload: ListingInput = {
      commodityId: form.commodityId,
      title: form.title,
      description: form.description,
      quantity: Number(form.quantity),
      unit: form.unit,
      pricePerUnit: Number(form.pricePerUnit),
      minOrderQty: Number(form.minOrderQty),
      regionId: form.regionId,
      district: form.district,
      location: form.location,
      images: form.images,
    }

    setSubmitting(true)
    try {
      const result = editing && initial ? await updateListing(initial.id, payload) : await createListing(payload)
      if (!result.ok) {
        setErrors({ ...(result.fieldErrors ?? {}), form: result.error })
        toast.error(result.error)
        return
      }
      toast.success(editing ? 'Listing updated and sent for review' : 'Listing submitted for review')
      router.push('/farmer/listings')
      router.refresh()
    } catch (error) {
      console.log('[v0] listing submit failed:', error)
      setErrors({ form: 'We could not save your listing right now. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-5">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Produce details</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Buyers see this information on your listing. Be specific about quality and packaging.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormField id="commodityId" label="Commodity" error={errors.commodityId}>
              <NativeSelect
                id="commodityId"
                value={form.commodityId}
                onChange={(event) => {
                  const nextCommodity = getCommodity(event.target.value)
                  setForm((prev) => ({
                    ...prev,
                    commodityId: event.target.value,
                    unit: nextCommodity?.unit ?? prev.unit,
                    title: prev.title || (nextCommodity ? `${nextCommodity.name} — ` : prev.title),
                  }))
                }}
                className="h-10"
              >
                {COMMODITIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <FormField id="unit" label="Unit of sale" error={errors.unit}>
              <NativeSelect
                id="unit"
                value={form.unit}
                onChange={(event) => update('unit', event.target.value)}
                className="h-10"
              >
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <div className="mt-4">
            <FormField id="title" label="Listing title" error={errors.title} hint="e.g. Premium white maize — Mufindi">
              <Input
                id="title"
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                maxLength={90}
                placeholder="What are you selling and where?"
                className="h-10 text-sm"
              />
            </FormField>
          </div>

          <div className="mt-4">
            <FormField
              id="description"
              label="Description"
              error={errors.description}
              hint="Variety, moisture, grading, packaging and collection arrangements."
            >
              <Textarea
                id="description"
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                rows={5}
                maxLength={1500}
                placeholder="Tell buyers about the quality of your produce…"
                className="text-sm"
              />
            </FormField>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <FormField id="quantity" label={`Quantity available (${form.unit})`} error={errors.quantity}>
              <Input
                id="quantity"
                type="number"
                min={1}
                step="any"
                inputMode="decimal"
                value={form.quantity}
                onChange={(event) => update('quantity', event.target.value)}
                className="h-10 text-sm"
              />
            </FormField>
            <FormField id="pricePerUnit" label={`Price per ${form.unit} (TZS)`} error={errors.pricePerUnit}>
              <Input
                id="pricePerUnit"
                type="number"
                min={1}
                step="any"
                inputMode="decimal"
                value={form.pricePerUnit}
                onChange={(event) => update('pricePerUnit', event.target.value)}
                placeholder={marketPrice ? String(Math.round(marketPrice)) : '0'}
                className="h-10 text-sm"
              />
            </FormField>
            <FormField id="minOrderQty" label={`Minimum order (${form.unit})`} error={errors.minOrderQty}>
              <Input
                id="minOrderQty"
                type="number"
                min={1}
                step="any"
                inputMode="decimal"
                value={form.minOrderQty}
                onChange={(event) => update('minOrderQty', event.target.value)}
                className="h-10 text-sm"
              />
            </FormField>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Location</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormField id="regionId" label="Region" error={errors.regionId}>
              <NativeSelect
                id="regionId"
                value={form.regionId}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, regionId: event.target.value, district: '' }))
                  setErrors((prev) => ({ ...prev, regionId: '', district: '' }))
                }}
                className="h-10"
              >
                <option value="">Select region</option>
                {REGIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="district" label="District" error={errors.district}>
              <NativeSelect
                id="district"
                value={form.district}
                onChange={(event) => update('district', event.target.value)}
                disabled={!region}
                className="h-10 disabled:bg-muted"
              >
                <option value="">{region ? 'Select district' : 'Select a region first'}</option>
                {region?.districts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
          <div className="mt-4">
            <FormField id="location" label="Collection point (optional)" error={errors.location}>
              <Input
                id="location"
                value={form.location}
                onChange={(event) => update('location', event.target.value)}
                maxLength={120}
                placeholder="e.g. Kiyowela trading centre"
                className="h-10 text-sm"
              />
            </FormField>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold tracking-tight text-foreground">Product photos</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Add up to {MAX_IMAGES} photos. The first photo becomes your cover image.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="sr-only"
                onChange={(event) => handleFiles(event.target.files)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                disabled={uploading || form.images.length >= MAX_IMAGES}
                className="h-9 rounded-xl"
              >
                {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                Upload photos
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={addStockPhotos}
                disabled={form.images.length >= MAX_IMAGES}
                className="h-9 rounded-xl"
              >
                <ImagePlus className="size-4" />
                Use commodity photo
              </Button>
            </div>
          </div>

          {form.images.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-[13px] text-muted-foreground">
              No photos yet. Upload clear photos of the actual produce you are selling.
            </div>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {form.images.map((image, index) => (
                <li key={`${image.slice(-24)}-${index}`} className="relative overflow-hidden rounded-xl border border-border bg-muted">
                  <div className="relative aspect-[4/3]">
                    <Image src={image} alt={`Product photo ${index + 1}`} fill unoptimized className="object-cover" />
                  </div>
                  {index === 0 && (
                    <span className="absolute top-2 left-2 rounded-full bg-card/95 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-lg bg-card/95 text-destructive transition-colors hover:bg-danger-soft"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {errors.images && (
            <p role="alert" className="mt-2 text-xs text-destructive">
              {errors.images}
            </p>
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Review summary</h2>
          <dl className="mt-3 flex flex-col gap-2.5 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Commodity</dt>
              <dd className="font-medium text-foreground">{commodity?.name ?? '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Asking price</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {Number(form.pricePerUnit) > 0 ? `${formatTZS(Number(form.pricePerUnit))} / ${form.unit}` : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Available</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {Number(form.quantity) > 0 ? `${form.quantity} ${form.unit}` : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Reference market price</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {marketPrice ? formatTZS(Math.round(marketPrice)) : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Location</dt>
              <dd className="text-right font-medium text-foreground">
                {form.district ? `${form.district}${region ? `, ${region.name}` : ''}` : '—'}
              </dd>
            </div>
          </dl>
          <p className="mt-4 rounded-xl bg-brand-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-primary">
            Every new or edited listing is reviewed by a ShambaPulse administrator before buyers can see it.
          </p>
          {errors.form && (
            <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] text-destructive">
              {errors.form}
            </p>
          )}
          <Button type="submit" disabled={submitting || uploading} className="mt-4 h-11 w-full rounded-xl text-[15px]">
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {editing ? 'Saving changes…' : 'Submitting listing…'}
              </>
            ) : (
              <>
                <Save className="size-4" aria-hidden="true" />
                {editing ? 'Save and resubmit' : 'Submit listing for review'}
              </>
            )}
          </Button>
        </div>
      </aside>
    </form>
  )
}
