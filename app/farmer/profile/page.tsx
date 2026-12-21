'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Calculator,
  Check,
  CircleUserRound,
  GitCompareArrows,
  KeyRound,
  LockKeyhole,
  MapPin,
  Moon,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  Sun,
} from 'lucide-react'
import {
  DemoNotice,
  PageHeader,
  Segmented,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Badge } from '@/components/shared/status-badge'
import { FormField, PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { COMMODITIES, CURRENT_FARMER, REGIONS, getCommodity, getRegion } from '@/lib/data'
import { formatDate, initials } from '@/lib/format'
import { cn } from '@/lib/utils'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+?255\d{9}|0\d{9})$/

const MEMBER_SINCE = '2026-03-14T09:00:00+03:00'

type ProfileForm = {
  fullName: string
  phone: string
  email: string
  regionId: string
  district: string
  crops: string[]
}

type ProfileErrors = Partial<Record<keyof ProfileForm, string>>

type PasswordErrors = { current?: string; next?: string; confirm?: string }

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]

const PRICE_TYPE_OPTIONS = [
  { value: 'wholesale', label: 'Wholesale' },
  { value: 'retail', label: 'Retail' },
]

export default function ProfilePage() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  const [profile, setProfile] = React.useState<ProfileForm>({
    fullName: CURRENT_FARMER.name,
    phone: CURRENT_FARMER.phone,
    email: CURRENT_FARMER.email,
    regionId: CURRENT_FARMER.regionId,
    district: CURRENT_FARMER.district,
    crops: CURRENT_FARMER.commodityIds,
  })
  const [savedProfile, setSavedProfile] = React.useState<ProfileForm>(profile)
  const [profileErrors, setProfileErrors] = React.useState<ProfileErrors>({})

  const [passwords, setPasswords] = React.useState({ current: '', next: '', confirm: '' })
  const [passwordErrors, setPasswordErrors] = React.useState<PasswordErrors>({})

  const [settings, setSettings] = React.useState({
    defaultPriceType: 'wholesale' as 'wholesale' | 'retail',
    language: 'en',
    smsAlerts: true,
    weeklySummary: false,
  })

  const [deactivateOpen, setDeactivateOpen] = React.useState(false)

  const region = getRegion(savedProfile.regionId)
  const editableRegion = profile.regionId ? getRegion(profile.regionId) : undefined

  const isDirty = JSON.stringify(profile) !== JSON.stringify(savedProfile)

  function updateProfile<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setProfile((prev) => ({ ...prev, [key]: value }))
    if (profileErrors[key]) setProfileErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function toggleCrop(id: string) {
    setProfile((prev) => ({
      ...prev,
      crops: prev.crops.includes(id) ? prev.crops.filter((crop) => crop !== id) : [...prev.crops, id],
    }))
    if (profileErrors.crops) setProfileErrors((prev) => ({ ...prev, crops: undefined }))
  }

  function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: ProfileErrors = {}
    if (profile.fullName.trim().length < 3) next.fullName = 'Enter your full name.'
    if (!PHONE_RE.test(profile.phone.replace(/\s+/g, '')))
      next.phone = 'Enter a valid Tanzanian phone number, e.g. 0754 218 640.'
    if (!EMAIL_RE.test(profile.email.trim())) next.email = 'Enter a valid email address.'
    if (!profile.regionId) next.regionId = 'Select your region.'
    if (!profile.district) next.district = 'Select your district.'
    if (profile.crops.length === 0) next.crops = 'Choose at least one crop you grow or sell.'
    setProfileErrors(next)
    if (Object.keys(next).length > 0) return

    const normalized = {
      ...profile,
      fullName: profile.fullName.trim(),
      email: profile.email.trim(),
      phone: profile.phone.replace(/\s+/g, ''),
    }
    setProfile(normalized)
    setSavedProfile(normalized)
    toast.success('Profile updated (demo only — changes are not saved to a server)')
  }

  function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: PasswordErrors = {}
    if (!passwords.current) next.current = 'Enter your current password.'
    if (passwords.next.length < 8 || !/[A-Za-z]/.test(passwords.next) || !/\d/.test(passwords.next))
      next.next = 'Use at least 8 characters, including a letter and a number.'
    else if (passwords.next === passwords.current)
      next.next = 'Choose a password different from your current one.'
    if (passwords.confirm !== passwords.next) next.confirm = 'Passwords do not match.'
    setPasswordErrors(next)
    if (Object.keys(next).length > 0) return
    setPasswords({ current: '', next: '', confirm: '' })
    toast.success('Password updated (demo only — no password was actually changed)')
  }

  function saveSettings() {
    toast.success('Account settings saved for this session')
  }

  const avatarInitials = initials(savedProfile.fullName)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Account"
        title="My Profile"
        description="Manage your personal information, location, preferred crops, password and account settings."
      />

      <DemoNotice>
        Prototype profile: changes on this page are stored in memory for this session only and
        nothing is sent to a server.
      </DemoNotice>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-8">
          {/* Identity */}
          <Panel className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary font-display text-xl font-extrabold text-primary-foreground">
                {avatarInitials}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl leading-tight font-extrabold tracking-tight text-foreground">
                  {savedProfile.fullName}
                </h2>
                <p className="mt-1 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {savedProfile.district}, {region?.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Farmer ID {CURRENT_FARMER.id}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <Badge tone="success" icon={BadgeCheck}>
                    Active account
                  </Badge>
                  <Badge tone="brand">Farmer</Badge>
                  <span className="text-xs text-muted-foreground">
                    Member since {formatDate(MEMBER_SINCE)}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-[12.5px] font-medium text-muted-foreground">Preferred crops</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {savedProfile.crops.map((cropId) => {
                  const commodity = getCommodity(cropId)
                  if (!commodity) return null
                  return (
                    <span
                      key={cropId}
                      className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pr-3 pl-1 text-[13px] font-medium text-foreground"
                    >
                      <span className="relative size-6 overflow-hidden rounded-full bg-muted">
                        <Image
                          src={commodity.image}
                          alt=""
                          fill
                          sizes="24px"
                          className="object-cover"
                        />
                      </span>
                      {commodity.name}
                    </span>
                  )
                })}
              </div>
            </div>
          </Panel>

          {/* Personal information */}
          <Panel>
            <PanelHeader
              icon={CircleUserRound}
              title="Personal information"
              description="Keep your contact details and location up to date so alerts match your markets."
              action={
                isDirty ? (
                  <span className="rounded-full bg-warning-soft px-2.5 py-1 text-[11.5px] font-medium text-amber-800 dark:text-amber-300">
                    Unsaved changes
                  </span>
                ) : undefined
              }
            />
            <form onSubmit={saveProfile} noValidate>
              <PanelBody className="flex flex-col gap-4 pt-3">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="profile-name" label="Full name" error={profileErrors.fullName}>
                    <Input
                      id="profile-name"
                      autoComplete="name"
                      value={profile.fullName}
                      onChange={(event) => updateProfile('fullName', event.target.value)}
                      aria-invalid={Boolean(profileErrors.fullName) || undefined}
                      aria-describedby={profileErrors.fullName ? 'profile-name-error' : undefined}
                      className="h-9 px-3 text-sm"
                    />
                  </FormField>
                  <FormField id="profile-phone" label="Phone number" error={profileErrors.phone}>
                    <Input
                      id="profile-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={profile.phone}
                      onChange={(event) => updateProfile('phone', event.target.value)}
                      aria-invalid={Boolean(profileErrors.phone) || undefined}
                      aria-describedby={profileErrors.phone ? 'profile-phone-error' : undefined}
                      className="h-9 px-3 text-sm"
                    />
                  </FormField>
                </div>
                <FormField id="profile-email" label="Email address" error={profileErrors.email}>
                  <Input
                    id="profile-email"
                    type="email"
                    autoComplete="email"
                    value={profile.email}
                    onChange={(event) => updateProfile('email', event.target.value)}
                    aria-invalid={Boolean(profileErrors.email) || undefined}
                    aria-describedby={profileErrors.email ? 'profile-email-error' : undefined}
                    className="h-9 px-3 text-sm"
                  />
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="profile-region" label="Region" error={profileErrors.regionId}>
                    <NativeSelect
                      id="profile-region"
                      value={profile.regionId}
                      onChange={(event) => {
                        setProfile((prev) => ({
                          ...prev,
                          regionId: event.target.value,
                          district: '',
                        }))
                        setProfileErrors((prev) => ({
                          ...prev,
                          regionId: undefined,
                          district: undefined,
                        }))
                      }}
                      aria-invalid={Boolean(profileErrors.regionId) || undefined}
                    >
                      <option value="">Select region</option>
                      {REGIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormField>
                  <FormField id="profile-district" label="District" error={profileErrors.district}>
                    <NativeSelect
                      id="profile-district"
                      value={profile.district}
                      onChange={(event) => updateProfile('district', event.target.value)}
                      disabled={!editableRegion}
                      aria-invalid={Boolean(profileErrors.district) || undefined}
                      className="disabled:bg-muted"
                    >
                      <option value="">
                        {editableRegion ? 'Select district' : 'Select a region first'}
                      </option>
                      {editableRegion?.districts.map((district) => (
                        <option key={district} value={district}>
                          {district}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormField>
                </div>

                <fieldset>
                  <legend className="text-[13px] font-medium text-foreground">
                    Preferred commodities
                  </legend>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    We prioritise prices, comparisons and alerts for these crops.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {COMMODITIES.map((commodity) => {
                      const selected = profile.crops.includes(commodity.id)
                      return (
                        <button
                          key={commodity.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleCrop(commodity.id)}
                          className={cn(
                            'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                            selected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-card text-muted-foreground hover:border-ring/50 hover:text-foreground'
                          )}
                        >
                          {selected && <Check className="size-3.5" aria-hidden="true" />}
                          {commodity.name}
                        </button>
                      )
                    })}
                  </div>
                  {profileErrors.crops && (
                    <p role="alert" className="mt-1.5 text-xs text-destructive">
                      {profileErrors.crops}
                    </p>
                  )}
                </fieldset>
              </PanelBody>
              <PanelFooter>
                <button
                  type="button"
                  disabled={!isDirty}
                  onClick={() => {
                    setProfile(savedProfile)
                    setProfileErrors({})
                  }}
                  className="inline-flex h-9 items-center rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                >
                  Discard changes
                </button>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <Save className="size-4" aria-hidden="true" />
                  Save changes
                </button>
              </PanelFooter>
            </form>
          </Panel>

          {/* Password management */}
          <Panel>
            <PanelHeader
              icon={KeyRound}
              title="Password management"
              description="Use a strong password that you do not reuse on other sites."
            />
            <form onSubmit={savePassword} noValidate>
              <PanelBody className="grid gap-4 pt-3 sm:grid-cols-3">
                <FormField id="pw-current" label="Current password" error={passwordErrors.current}>
                  <PasswordInput
                    id="pw-current"
                    value={passwords.current}
                    onChange={(value) => {
                      setPasswords((prev) => ({ ...prev, current: value }))
                      if (passwordErrors.current)
                        setPasswordErrors((prev) => ({ ...prev, current: undefined }))
                    }}
                    placeholder="Current password"
                    invalid={Boolean(passwordErrors.current)}
                    describedBy={passwordErrors.current ? 'pw-current-error' : undefined}
                  />
                </FormField>
                <FormField
                  id="pw-next"
                  label="New password"
                  error={passwordErrors.next}
                  hint="At least 8 characters with a letter and a number."
                >
                  <PasswordInput
                    id="pw-next"
                    value={passwords.next}
                    onChange={(value) => {
                      setPasswords((prev) => ({ ...prev, next: value }))
                      if (passwordErrors.next)
                        setPasswordErrors((prev) => ({ ...prev, next: undefined }))
                    }}
                    placeholder="New password"
                    autoComplete="new-password"
                    invalid={Boolean(passwordErrors.next)}
                    describedBy={passwordErrors.next ? 'pw-next-error' : 'pw-next-hint'}
                  />
                </FormField>
                <FormField id="pw-confirm" label="Confirm new password" error={passwordErrors.confirm}>
                  <PasswordInput
                    id="pw-confirm"
                    value={passwords.confirm}
                    onChange={(value) => {
                      setPasswords((prev) => ({ ...prev, confirm: value }))
                      if (passwordErrors.confirm)
                        setPasswordErrors((prev) => ({ ...prev, confirm: undefined }))
                    }}
                    placeholder="Repeat new password"
                    autoComplete="new-password"
                    invalid={Boolean(passwordErrors.confirm)}
                    describedBy={passwordErrors.confirm ? 'pw-confirm-error' : undefined}
                  />
                </FormField>
              </PanelBody>
              <PanelFooter>
                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <LockKeyhole className="size-3.5" aria-hidden="true" />
                  Demo only — no password is actually stored or changed.
                </p>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Update password
                </button>
              </PanelFooter>
            </form>
          </Panel>

          {/* Account settings */}
          <Panel>
            <PanelHeader
              icon={SlidersHorizontal}
              title="Account settings"
              description="Preferences that change how ShambaPulse looks and behaves for you."
            />
            <PanelBody className="flex flex-col gap-5 pt-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-foreground">Appearance</span>
                  <p className="text-xs text-muted-foreground">
                    Switch between a light interface and a low-glare dark theme.
                  </p>
                  <Segmented
                    options={THEME_OPTIONS}
                    value={mounted && theme === 'dark' ? 'dark' : 'light'}
                    onChange={(value) => setTheme(value)}
                    ariaLabel="Select colour theme"
                    className="mt-1 w-fit"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-foreground">
                    Default price type
                  </span>
                  <p className="text-xs text-muted-foreground">
                    The price type shown first when you open market prices.
                  </p>
                  <Segmented
                    options={PRICE_TYPE_OPTIONS}
                    value={settings.defaultPriceType}
                    onChange={(value) =>
                      setSettings((prev) => ({
                        ...prev,
                        defaultPriceType: value as 'wholesale' | 'retail',
                      }))
                    }
                    ariaLabel="Select default price type"
                    className="mt-1 w-fit"
                  />
                </div>
              </div>

              <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="profile-language" className="text-[13px] font-medium text-foreground">
                    Language
                  </Label>
                  <NativeSelect
                    id="profile-language"
                    value={settings.language}
                    onChange={(event) =>
                      setSettings((prev) => ({ ...prev, language: event.target.value }))
                    }
                  >
                    <option value="en">English</option>
                    <option value="sw">Kiswahili (planned)</option>
                  </NativeSelect>
                  <p className="text-[11.5px] text-muted-foreground">
                    A full Kiswahili interface is planned and not available in this prototype.
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border bg-background px-3.5 py-3">
                    <span>
                      <span className="block text-[13px] font-medium text-foreground">
                        SMS price alerts
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Receive important price alerts by SMS where network coverage allows.
                      </span>
                    </span>
                    <Switch
                      checked={settings.smsAlerts}
                      onCheckedChange={(checked) =>
                        setSettings((prev) => ({ ...prev, smsAlerts: checked }))
                      }
                      aria-label="SMS price alerts"
                    />
                  </label>
                  <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border bg-background px-3.5 py-3">
                    <span>
                      <span className="block text-[13px] font-medium text-foreground">
                        Weekly market summary
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Get a short summary of price movements for your crops each week.
                      </span>
                    </span>
                    <Switch
                      checked={settings.weeklySummary}
                      onCheckedChange={(checked) =>
                        setSettings((prev) => ({ ...prev, weeklySummary: checked }))
                      }
                      aria-label="Weekly market summary"
                    />
                  </label>
                </div>
              </div>
            </PanelBody>
            <PanelFooter>
              <p className="text-xs text-muted-foreground">
                Appearance changes apply immediately; other settings apply for this session.
              </p>
              <button
                type="button"
                onClick={saveSettings}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Save className="size-4" aria-hidden="true" />
                Save settings
              </button>
            </PanelFooter>
          </Panel>

          {/* Danger zone */}
          <Panel className="border-destructive/30">
            <PanelHeader
              icon={ShieldAlert}
              title="Deactivate account"
              description="Temporarily disable your farmer profile. You can ask support to reactivate it at any time."
            />
            <PanelFooter className="border-destructive/20 bg-danger-soft/50">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Deactivating hides your saved crops and stops all alerts in a production account.
              </p>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setDeactivateOpen(true)}
                className="h-9 rounded-xl px-3.5 text-[13px]"
              >
                Deactivate account
              </Button>
            </PanelFooter>
          </Panel>
        </div>

        {/* Side column */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-4">
          <Panel>
            <PanelHeader
              icon={CircleUserRound}
              title="Profile summary"
              description="What other farmers and verifiers would see"
            />
            <PanelBody className="pt-3">
              <dl className="flex flex-col divide-y divide-border text-sm">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Farmer ID</dt>
                  <dd className="font-medium text-foreground tabular-nums">{CURRENT_FARMER.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Region</dt>
                  <dd className="font-medium text-foreground">{region?.name}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">District</dt>
                  <dd className="font-medium text-foreground">{savedProfile.district}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Preferred crops</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {savedProfile.crops.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Member since</dt>
                  <dd className="font-medium text-foreground">{formatDate(MEMBER_SINCE)}</dd>
                </div>
              </dl>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader
              icon={ArrowRight}
              title="Quick links"
              description="Jump to the tools you use most"
            />
            <PanelBody className="flex flex-col gap-1 pt-2">
              {[
                { href: '/farmer/market-prices', label: 'Check market prices', icon: Star },
                { href: '/farmer/compare', label: 'Compare markets', icon: GitCompareArrows },
                { href: '/farmer/calculator', label: 'Selling returns calculator', icon: Calculator },
                { href: '/farmer/notifications', label: 'Notifications & alerts', icon: BellRing },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex h-10 items-center gap-3 rounded-xl px-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <link.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span className="flex-1">{link.label}</span>
                  <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </Link>
              ))}
            </PanelBody>
          </Panel>
        </div>
      </div>

      <Dialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              Deactivate your farmer account?
            </DialogTitle>
            <DialogDescription className="leading-relaxed">
              This is a prototype, so nothing will really be deactivated. In a production account,
              deactivating would hide your profile, stop price alerts and keep your saved items
              until you return.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeactivateOpen(false)}
              className="h-9 rounded-xl px-3.5 text-[13px]"
            >
              Keep my account
            </Button>
            <Button
              type="button"
              onClick={() => {
                setDeactivateOpen(false)
                toast.success('Demo only: account deactivation was not applied')
              }}
              className="h-9 rounded-xl bg-destructive px-3.5 text-[13px] text-white hover:bg-destructive/90"
            >
              Deactivate (demo)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
