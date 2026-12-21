'use client'

import * as React from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import {
  ImagePlus,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Search,
  SearchX,
} from 'lucide-react'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody } from '@/components/shared/panel'
import { Badge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  COMMODITIES,
  COMMODITY_CATEGORIES,
  MARKETS,
  type Commodity,
} from '@/lib/data'
import { formatDate, formatNumber, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

type ManagedCommodity = Commodity & {
  active: boolean
  imageUpdatedAt?: string
  isNew?: boolean
}

type CommodityForm = {
  name: string
  localName: string
  category: string
  unit: string
  unitKg: string
  basePrice: string
  description: string
  image: string
  active: boolean
}

const UNIT_SUGGESTIONS = [
  '90 kg bag',
  '100 kg bag',
  '60 kg bag',
  '50 kg bag',
  '25 kg bag',
  '20 kg crate',
  '1 kg',
]

const EMPTY_FORM: CommodityForm = {
  name: '',
  localName: '',
  category: COMMODITY_CATEGORIES[0],
  unit: '100 kg bag',
  unitKg: '100',
  basePrice: '',
  description: '',
  image: '',
  active: true,
}

type FormErrors = Partial<Record<'name' | 'category' | 'unit' | 'unitKg' | 'basePrice', string>>

export default function AdminCommoditiesPage() {
  const [items, setItems] = React.useState<ManagedCommodity[]>(() =>
    COMMODITIES.map((commodity) => ({ ...commodity, active: true }))
  )
  const [search, setSearch] = React.useState('')
  const [categoryFilter, setCategoryFilter] = React.useState('all')

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<CommodityForm>(EMPTY_FORM)
  const [errors, setErrors] = React.useState<FormErrors>({})

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (query) {
        const haystack = [item.name, item.localName, item.category, item.description]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
  }, [items, search, categoryFilter])

  const activeCount = items.filter((item) => item.active).length
  const categoriesUsed = new Set(items.map((item) => item.category)).size
  const unitsUsed = new Set(items.map((item) => item.unit)).size

  const editingItem = editingId ? items.find((item) => item.id === editingId) : null

  function openAddDialog() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setDialogOpen(true)
  }

  function openEditDialog(item: ManagedCommodity) {
    setEditingId(item.id)
    setForm({
      name: item.name,
      localName: item.localName,
      category: item.category,
      unit: item.unit,
      unitKg: String(item.unitKg),
      basePrice: String(item.basePrice),
      description: item.description,
      image: item.image,
      active: item.active,
    })
    setErrors({})
    setDialogOpen(true)
  }

  function updateForm<K extends keyof CommodityForm>(key: K, value: CommodityForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleImageFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file')
      return
    }
    const objectUrl = URL.createObjectURL(file)
    updateForm('image', objectUrl)
    toast.success('Image attached for this demo session')
  }

  function saveCommodity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FormErrors = {}
    if (form.name.trim().length < 2) next.name = 'Enter the commodity name.'
    if (!form.category) next.category = 'Select a category.'
    if (!form.unit.trim()) next.unit = 'Enter a measurement unit, e.g. 100 kg bag.'
    const unitKg = Number(form.unitKg)
    if (!Number.isFinite(unitKg) || unitKg <= 0) next.unitKg = 'Enter the unit weight in kilograms.'
    const basePrice = Number(form.basePrice)
    if (!Number.isFinite(basePrice) || basePrice <= 0)
      next.basePrice = 'Enter a reference base price greater than zero.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    if (editingItem) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingItem.id
            ? {
                ...item,
                name: form.name.trim(),
                localName: form.localName.trim() || item.localName,
                category: form.category,
                unit: form.unit.trim(),
                unitKg,
                basePrice,
                description: form.description.trim() || item.description,
                image: form.image || item.image,
                active: form.active,
              }
            : item
        )
      )
      toast.success(`${form.name.trim()} updated (demo session only)`)
    } else {
      const newItem: ManagedCommodity = {
        id: `${form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
        name: form.name.trim(),
        localName: form.localName.trim() || '—',
        category: form.category,
        unit: form.unit.trim(),
        unitKg,
        basePrice,
        description: form.description.trim() || 'Added in the demo admin portal.',
        image: form.image,
        recentDrift: 0,
        volatility: 0.03,
        seasonality: Array(12).fill(1),
        active: form.active,
        isNew: true,
        imageUpdatedAt: new Date().toISOString(),
      }
      setItems((prev) => [newItem, ...prev])
      toast.success(`${newItem.name} added to the demo catalogue`)
    }
    setDialogOpen(false)
  }

  function toggleActive(item: ManagedCommodity) {
    setItems((prev) =>
      prev.map((entry) => (entry.id === item.id ? { ...entry, active: !entry.active } : entry))
    )
    toast(
      item.active
        ? `${item.name} deactivated — hidden from farmer price pages (demo)`
        : `${item.name} activated (demo)`
    )
  }

  const suggestedUnits = Array.from(new Set([...UNIT_SUGGESTIONS, ...items.map((item) => item.unit)]))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Commodity Management"
        description="Add and edit commodities, manage categories and measurement units, and control which crops are active on the platform."
        actions={
          <button
            type="button"
            onClick={openAddDialog}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add commodity
          </button>
        }
      />

      <DemoNotice>
        Catalogue changes are kept in memory for this demo session only. New commodities are not
        connected to the generated price dataset.
      </DemoNotice>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total commodities" value={formatNumber(items.length)} hint="In the demo catalogue" icon={Package} tone="brand" />
        <StatCard label="Active commodities" value={formatNumber(activeCount)} hint={`${items.length - activeCount} deactivated`} icon={Package} tone="info" />
        <StatCard label="Categories in use" value={formatNumber(categoriesUsed)} hint={`of ${COMMODITY_CATEGORIES.length} configured categories`} icon={Package} tone="neutral" />
        <StatCard label="Measurement units" value={formatNumber(unitsUsed)} hint="Distinct selling units" icon={Scale} tone="warning" />
      </div>

      <Panel>
        <PanelHeader
          icon={Package}
          title="Commodity catalogue"
          description={`${filtered.length} of ${items.length} commodities shown`}
        />
        <PanelBody className="flex flex-col gap-4 pt-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="grid w-full gap-3 sm:grid-cols-2 md:max-w-xl">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="commodity-search" className="text-[12.5px] font-medium text-muted-foreground">
                  Search commodities
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="commodity-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Name, category or description…"
                    className="h-9 pr-3 pl-9 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="commodity-category" className="text-[12.5px] font-medium text-muted-foreground">
                  Category
                </Label>
                <NativeSelect
                  id="commodity-category"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="all">All categories</option>
                  {COMMODITY_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>
            {(search || categoryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCategoryFilter('all')
                }}
                className="inline-flex h-8 w-fit items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Clear filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {COMMODITY_CATEGORIES.map((category) => {
              const count = items.filter((item) => item.category === category).length
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setCategoryFilter(categoryFilter === category ? 'all' : category)}
                  aria-pressed={categoryFilter === category}
                  className={cn(
                    'inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors',
                    categoryFilter === category
                      ? 'border-primary bg-brand-soft text-primary'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  {category}
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </PanelBody>

        {filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No commodities match your search"
            description="Try a different name or clear the category filter."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCategoryFilter('all')
                }}
                className="inline-flex h-9 items-center rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="mt-4 overflow-x-auto border-t border-border">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  {['Commodity', 'Category', 'Measurement unit', 'Reference price', 'Markets', 'Status'].map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={cn(
                        'py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase',
                        index === 0 ? 'pr-3 pl-5' : 'px-3',
                        index === 3 && 'text-right'
                      )}
                    >
                      {heading}
                    </th>
                  ))}
                  <th scope="col" className="py-2.5 pr-5 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => {
                  const marketCount = MARKETS.filter((market) =>
                    market.commodities.includes(item.id)
                  ).length
                  return (
                    <tr
                      key={item.id}
                      className={cn(
                        'transition-colors hover:bg-muted/40',
                        !item.active && 'bg-muted/30'
                      )}
                    >
                      <td className="py-3 pr-3 pl-5">
                        <div className="flex items-center gap-3">
                          <span className="relative inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                            {item.image ? (
                              <Image
                                src={item.image}
                                alt={`${item.name} — catalogue photo`}
                                fill
                                sizes="44px"
                                className="object-cover"
                                unoptimized={item.image.startsWith('blob:')}
                              />
                            ) : (
                              <Package className="size-5 text-muted-foreground" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                              {item.name}
                              {item.isNew && <Badge tone="info">New</Badge>}
                            </p>
                            <p className="text-[11.5px] text-muted-foreground">
                              {item.localName} · {item.unitKg} kg
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone="neutral">{item.category}</Badge>
                      </td>
                      <td className="px-3 py-3 text-[13px] whitespace-nowrap text-foreground">
                        {item.unit}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <p className="text-[13px] font-semibold text-foreground tabular-nums">
                          {formatTZS(item.basePrice)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">base reference</p>
                      </td>
                      <td className="px-3 py-3 text-[13px] text-foreground tabular-nums">
                        {marketCount} <span className="text-[11.5px] text-muted-foreground">of {MARKETS.length}</span>
                      </td>
                      <td className="px-3 py-3">
                        <label className="inline-flex cursor-pointer items-center gap-2.5">
                          <Switch
                            checked={item.active}
                            onCheckedChange={() => toggleActive(item)}
                            aria-label={`${item.active ? 'Deactivate' : 'Activate'} ${item.name}`}
                          />
                          <span
                            className={cn(
                              'text-[12.5px] font-medium',
                              item.active ? 'text-positive' : 'text-muted-foreground'
                            )}
                          >
                            {item.active ? 'Active' : 'Inactive'}
                          </span>
                        </label>
                        {item.imageUpdatedAt && (
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Image updated {formatDate(item.imageUpdatedAt)}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditDialog(item)}
                          aria-label={`Edit ${item.name}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Add / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              {editingItem ? `Edit ${editingItem.name}` : 'Add a commodity'}
            </DialogTitle>
            <DialogDescription>
              {editingItem
                ? 'Update the commodity information, measurement unit and visibility in the demo catalogue.'
                : 'Create a new commodity in the demo catalogue. It will not have historical price records.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveCommodity} noValidate className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="commodity-name" className="text-[13px]">
                  Commodity name
                </Label>
                <Input
                  id="commodity-name"
                  value={form.name}
                  onChange={(event) => updateForm('name', event.target.value)}
                  placeholder="e.g. Sorghum"
                  aria-invalid={Boolean(errors.name) || undefined}
                  className="h-9 text-sm"
                />
                {errors.name && <p role="alert" className="text-xs text-destructive">{errors.name}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="commodity-local" className="text-[13px]">
                  Local name <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="commodity-local"
                  value={form.localName}
                  onChange={(event) => updateForm('localName', event.target.value)}
                  placeholder="e.g. Mtama"
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="commodity-cat" className="text-[13px]">
                  Category
                </Label>
                <NativeSelect
                  id="commodity-cat"
                  value={form.category}
                  onChange={(event) => updateForm('category', event.target.value)}
                  aria-invalid={Boolean(errors.category) || undefined}
                >
                  {COMMODITY_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </NativeSelect>
                {errors.category && <p role="alert" className="text-xs text-destructive">{errors.category}</p>}
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="commodity-unit" className="text-[13px]">
                  Measurement unit
                </Label>
                <Input
                  id="commodity-unit"
                  list="unit-suggestions"
                  value={form.unit}
                  onChange={(event) => updateForm('unit', event.target.value)}
                  placeholder="e.g. 100 kg bag"
                  aria-invalid={Boolean(errors.unit) || undefined}
                  className="h-9 text-sm"
                />
                <datalist id="unit-suggestions">
                  {suggestedUnits.map((unit) => (
                    <option key={unit} value={unit} />
                  ))}
                </datalist>
                {errors.unit && <p role="alert" className="text-xs text-destructive">{errors.unit}</p>}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commodity-unit-weight" className="text-[13px]">
                Unit weight (kg)
              </Label>
              <Input
                id="commodity-unit-weight"
                type="number"
                inputMode="decimal"
                min={0}
                step={1}
                value={form.unitKg}
                onChange={(event) => updateForm('unitKg', event.target.value)}
                aria-invalid={Boolean(errors.unitKg) || undefined}
                className="h-9 text-sm tabular-nums"
              />
              {errors.unitKg ? (
                <p role="alert" className="text-xs text-destructive">{errors.unitKg}</p>
              ) : (
                <p className="text-[11.5px] text-muted-foreground">
                  Used to estimate transport costs per kilometre.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commodity-price" className="text-[13px]">
                Reference base price per unit (TZS)
              </Label>
              <Input
                id="commodity-price"
                type="number"
                inputMode="decimal"
                min={0}
                step={500}
                value={form.basePrice}
                onChange={(event) => updateForm('basePrice', event.target.value)}
                placeholder="e.g. 85000"
                aria-invalid={Boolean(errors.basePrice) || undefined}
                className="h-9 text-sm tabular-nums"
              />
              {errors.basePrice && <p role="alert" className="text-xs text-destructive">{errors.basePrice}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="commodity-description" className="text-[13px]">
                Description
              </Label>
              <Textarea
                id="commodity-description"
                rows={3}
                value={form.description}
                onChange={(event) => updateForm('description', event.target.value)}
                placeholder="Short description shown on commodity cards…"
                className="text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-foreground">Commodity image</span>
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 p-3">
                <span className="relative inline-flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                  {form.image ? (
                    <Image
                      src={form.image}
                      alt="Commodity image preview"
                      fill
                      sizes="56px"
                      className="object-cover"
                      unoptimized={form.image.startsWith('blob:')}
                    />
                  ) : (
                    <ImagePlus className="size-5 text-muted-foreground" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="commodity-image-file"
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-within:ring-3 focus-within:ring-ring/40"
                  >
                    <ImagePlus className="size-3.5" aria-hidden="true" />
                    {form.image ? 'Replace image' : 'Upload image'}
                  </label>
                  <input
                    id="commodity-image-file"
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="sr-only"
                  />
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                    Preview only — uploads are kept in your browser for this session and not sent
                    to a server.
                  </p>
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border px-3.5 py-3">
              <span>
                <span className="block text-[13px] font-medium text-foreground">
                  Active on the platform
                </span>
                <span className="block text-xs text-muted-foreground">
                  Inactive commodities are hidden from farmer-facing pages.
                </span>
              </span>
              <Switch
                checked={form.active}
                onCheckedChange={(checked) => updateForm('active', checked)}
                aria-label="Active on the platform"
              />
            </label>

            <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="h-9 rounded-xl px-3.5 text-[13px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="h-9 rounded-xl px-4 text-[13px]">
                {editingItem ? 'Save changes' : 'Add commodity'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
