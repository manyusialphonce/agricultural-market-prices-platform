'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { FormField } from '@/components/auth/password-input'
import { updateProfile } from '@/app/actions/auth'
import { COMMODITIES, REGIONS, getRegion } from '@/lib/data'
import { cn } from '@/lib/utils'

export function ProfileForm({
  role,
  initial,
}: {
  role: 'farmer' | 'buyer'
  initial: {
    name: string
    email: string
    phone: string
    regionId: string
    district: string
    crops: string[]
  }
}) {
  const router = useRouter()
  const [name, setName] = React.useState(initial.name)
  const [phone, setPhone] = React.useState(initial.phone)
  const [regionId, setRegionId] = React.useState(initial.regionId)
  const [district, setDistrict] = React.useState(initial.district)
  const [crops, setCrops] = React.useState<string[]>(initial.crops)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState(false)

  const region = regionId ? getRegion(regionId) : undefined

  function toggleCrop(id: string) {
    setCrops((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
    if (errors.crops) setErrors((prev) => ({ ...prev, crops: '' }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      const result = await updateProfile({ name, phone, regionId, district, crops })
      if (!result.ok) {
        setErrors({ ...(result.fieldErrors ?? {}), form: result.error })
        toast.error(result.error)
        return
      }
      setErrors({})
      toast.success('Profile updated')
      router.refresh()
    } catch (error) {
      console.log('[v0] profile update failed:', error)
      setErrors({ form: 'We could not save your profile. Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="profile-name" label="Full name" error={errors.name}>
          <Input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            className="h-10 text-sm"
          />
        </FormField>
        <FormField id="profile-phone" label="Phone number" error={errors.phone} hint="Used to sign in and for buyer or farmer contact.">
          <Input
            id="profile-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="h-10 text-sm"
          />
        </FormField>
        <FormField id="profile-email" label="Email address" hint="Contact support to change your sign-in email.">
          <Input id="profile-email" value={initial.email} readOnly disabled className="h-10 bg-muted text-sm" />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="profile-region" label="Region" error={errors.regionId}>
            <NativeSelect
              id="profile-region"
              value={regionId}
              onChange={(event) => {
                setRegionId(event.target.value)
                setDistrict('')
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
          <FormField id="profile-district" label="District" error={errors.district}>
            <NativeSelect
              id="profile-district"
              value={district}
              onChange={(event) => setDistrict(event.target.value)}
              disabled={!region}
              className="h-10 disabled:bg-muted"
            >
              <option value="">{region ? 'Select district' : 'Region first'}</option>
              {region?.districts.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </div>

      <fieldset>
        <legend className="text-[13px] font-medium text-foreground">
          {role === 'farmer' ? 'Crops you grow' : 'Commodities you buy'}
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {COMMODITIES.map((commodity) => {
            const selected = crops.includes(commodity.id)
            return (
              <button
                key={commodity.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleCrop(commodity.id)}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                {selected && <Check className="size-3.5" aria-hidden="true" />}
                {commodity.name}
              </button>
            )
          })}
        </div>
        {errors.crops && (
          <p role="alert" className="mt-1.5 text-xs text-destructive">
            {errors.crops}
          </p>
        )}
      </fieldset>

      {errors.form && (
        <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-destructive">
          {errors.form}
        </p>
      )}

      <div>
        <Button type="submit" disabled={saving} className="h-10 rounded-xl">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save changes
        </Button>
      </div>
    </form>
  )
}
