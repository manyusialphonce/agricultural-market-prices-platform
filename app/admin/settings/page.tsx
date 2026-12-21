'use client'

import * as React from 'react'
import { toast } from 'sonner'
import {
  BellRing,
  LockKeyhole,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { DemoNotice, PageHeader } from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type PlatformSettings = {
  platformName: string
  supportEmail: string
  adminEmail: string
  currency: string
  timezone: string
  language: string
  showDemoBanner: boolean
  publicBrowsing: boolean
  requireVerification: boolean
  allowContributors: boolean
  emailOnReject: boolean
  deviationThreshold: string
  minMarketsPerCommodity: string
  maxSubmissionAge: string
  smsSenderId: string
  emailSender: string
  weeklySummaryDay: string
  notifyPriceJumps: boolean
  twoFactor: boolean
  sessionTimeout: string
  auditRetention: string
}

const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: 'ShambaPulse',
  supportEmail: 'support@shambapulse.co.tz',
  adminEmail: 'grace.mushi@shambapulse.co.tz',
  currency: 'TZS',
  timezone: 'Africa/Dar_es_Salaam',
  language: 'en',
  showDemoBanner: true,
  publicBrowsing: true,
  requireVerification: true,
  allowContributors: true,
  emailOnReject: true,
  deviationThreshold: '25',
  minMarketsPerCommodity: '3',
  maxSubmissionAge: '3',
  smsSenderId: 'ShambaPulse',
  emailSender: 'alerts@shambapulse.co.tz',
  weeklySummaryDay: 'monday',
  notifyPriceJumps: true,
  twoFactor: true,
  sessionTimeout: '30',
  auditRetention: '90',
}

function SettingSwitch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border bg-background px-3.5 py-3">
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-foreground">{label}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{hint}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  )
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = React.useState<PlatformSettings>(DEFAULT_SETTINGS)
  const [saved, setSaved] = React.useState<PlatformSettings>(DEFAULT_SETTINGS)
  const [resetOpen, setResetOpen] = React.useState(false)

  const dirty = JSON.stringify(settings) !== JSON.stringify(saved)

  function update<K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  function saveAll() {
    setSaved(settings)
    toast.success('Platform settings saved for this demo session')
  }

  function discard() {
    setSettings(saved)
    toast('Unsaved changes discarded')
  }

  function resetDemoData() {
    setResetOpen(false)
    toast.success('Demo data reset — reloading the demo workspace…')
    window.setTimeout(() => {
      window.location.reload()
    }, 700)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Configuration"
        title="Platform Settings"
        description="Configure general platform details, price verification rules, notifications and administrator security."
        actions={
          <>
            {dirty && (
              <span className="inline-flex h-9 items-center rounded-xl bg-warning-soft px-3 text-xs font-medium text-amber-800 dark:text-amber-300">
                Unsaved changes
              </span>
            )}
            <button
              type="button"
              onClick={saveAll}
              disabled={!dirty}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
            >
              <Save className="size-4" aria-hidden="true" />
              Save all changes
            </button>
          </>
        }
      />

      <DemoNotice>
        Settings are stored in memory for this session and do not change the behaviour of the demo
        prototype.
      </DemoNotice>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* General */}
        <div className="min-w-0 lg:col-span-7">
          <Panel>
            <PanelHeader
              icon={Settings}
              title="General settings"
              description="Core platform identity and regional defaults."
            />
            <PanelBody className="flex flex-col gap-4 pt-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-platform" className="text-[13px]">
                    Platform name
                  </Label>
                  <Input
                    id="settings-platform"
                    value={settings.platformName}
                    onChange={(event) => update('platformName', event.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-support" className="text-[13px]">
                    Farmer support email
                  </Label>
                  <Input
                    id="settings-support"
                    type="email"
                    value={settings.supportEmail}
                    onChange={(event) => update('supportEmail', event.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-admin-email" className="text-[13px]">
                    Administrator email
                  </Label>
                  <Input
                    id="settings-admin-email"
                    type="email"
                    value={settings.adminEmail}
                    onChange={(event) => update('adminEmail', event.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-currency" className="text-[13px]">
                    Default currency
                  </Label>
                  <NativeSelect
                    id="settings-currency"
                    value={settings.currency}
                    onChange={(event) => update('currency', event.target.value)}
                  >
                    <option value="TZS">TZS — Tanzanian Shilling</option>
                  </NativeSelect>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-timezone" className="text-[13px]">
                    Timezone
                  </Label>
                  <NativeSelect
                    id="settings-timezone"
                    value={settings.timezone}
                    onChange={(event) => update('timezone', event.target.value)}
                  >
                    <option value="Africa/Dar_es_Salaam">Africa/Dar es Salaam (EAT, UTC+3)</option>
                  </NativeSelect>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-language" className="text-[13px]">
                    Default language
                  </Label>
                  <NativeSelect
                    id="settings-language"
                    value={settings.language}
                    onChange={(event) => update('language', event.target.value)}
                  >
                    <option value="en">English</option>
                    <option value="sw">Kiswahili (planned)</option>
                  </NativeSelect>
                </div>
              </div>

              <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
                <SettingSwitch
                  label="Show demo-data banner"
                  hint="Display the sample-data disclaimer on farmer and admin pages."
                  checked={settings.showDemoBanner}
                  onChange={(checked) => update('showDemoBanner', checked)}
                />
                <SettingSwitch
                  label="Public price browsing"
                  hint="Allow visitors to view market prices without signing in."
                  checked={settings.publicBrowsing}
                  onChange={(checked) => update('publicBrowsing', checked)}
                />
              </div>
            </PanelBody>
          </Panel>
        </div>

        {/* Verification rules */}
        <div className="min-w-0 lg:col-span-5">
          <Panel className="h-full">
            <PanelHeader
              icon={ShieldCheck}
              title="Price verification rules"
              description="Control how submitted prices are checked before farmers see them."
            />
            <PanelBody className="flex flex-col gap-4 pt-3">
              <SettingSwitch
                label="Require verification before publishing"
                hint="Pending submissions stay hidden from farmer price pages until a verifier approves them."
                checked={settings.requireVerification}
                onChange={(checked) => update('requireVerification', checked)}
              />
              <SettingSwitch
                label="Allow contributors to submit prices"
                hint="Verified contributors can submit observations from their local markets."
                checked={settings.allowContributors}
                onChange={(checked) => update('allowContributors', checked)}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-deviation" className="text-[12.5px] font-medium text-muted-foreground">
                    Auto-flag threshold (%)
                  </Label>
                  <Input
                    id="settings-deviation"
                    type="number"
                    min={1}
                    max={100}
                    value={settings.deviationThreshold}
                    onChange={(event) => update('deviationThreshold', event.target.value)}
                    className="h-9 text-sm tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-min-markets" className="text-[12.5px] font-medium text-muted-foreground">
                    Min markets / crop
                  </Label>
                  <Input
                    id="settings-min-markets"
                    type="number"
                    min={1}
                    value={settings.minMarketsPerCommodity}
                    onChange={(event) => update('minMarketsPerCommodity', event.target.value)}
                    className="h-9 text-sm tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-submission-age" className="text-[12.5px] font-medium text-muted-foreground">
                    Max age (days)
                  </Label>
                  <Input
                    id="settings-submission-age"
                    type="number"
                    min={1}
                    value={settings.maxSubmissionAge}
                    onChange={(event) => update('maxSubmissionAge', event.target.value)}
                    className="h-9 text-sm tabular-nums"
                  />
                </div>
              </div>
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                Submissions that deviate more than {settings.deviationThreshold || '25'}% from the
                30-day average are automatically flagged for a second review. Submissions older than{' '}
                {settings.maxSubmissionAge || '3'} day(s) are rejected automatically.
              </p>
            </PanelBody>
          </Panel>
        </div>

        {/* Notifications */}
        <div className="min-w-0 lg:col-span-6">
          <Panel className="h-full">
            <PanelHeader
              icon={BellRing}
              title="Alerts & notifications"
              description="Sender details and administrator alerts for platform activity."
            />
            <PanelBody className="flex flex-col gap-4 pt-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-sms-sender" className="text-[13px]">
                    SMS sender ID
                  </Label>
                  <Input
                    id="settings-sms-sender"
                    value={settings.smsSenderId}
                    onChange={(event) => update('smsSenderId', event.target.value.slice(0, 11))}
                    className="h-9 text-sm"
                  />
                  <p className="text-[11.5px] text-muted-foreground">Up to 11 characters.</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-email-sender" className="text-[13px]">
                    Email sender address
                  </Label>
                  <Input
                    id="settings-email-sender"
                    type="email"
                    value={settings.emailSender}
                    onChange={(event) => update('emailSender', event.target.value)}
                    className="h-9 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-weekly-day" className="text-[13px]">
                  Weekly market summary day
                </Label>
                <NativeSelect
                  id="settings-weekly-day"
                  value={settings.weeklySummaryDay}
                  onChange={(event) => update('weeklySummaryDay', event.target.value)}
                  wrapperClassName="sm:w-56"
                >
                  <option value="monday">Monday</option>
                  <option value="tuesday">Tuesday</option>
                  <option value="wednesday">Wednesday</option>
                  <option value="thursday">Thursday</option>
                  <option value="friday">Friday</option>
                </NativeSelect>
              </div>
              <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
                <SettingSwitch
                  label="Notify admins on rejected submissions"
                  hint="Send a summary email when submissions are rejected."
                  checked={settings.emailOnReject}
                  onChange={(checked) => update('emailOnReject', checked)}
                />
                <SettingSwitch
                  label="Alert farmers on price jumps above 10%"
                  hint="Trigger a notification when a crop moves sharply in a week."
                  checked={settings.notifyPriceJumps}
                  onChange={(checked) => update('notifyPriceJumps', checked)}
                />
              </div>
            </PanelBody>
          </Panel>
        </div>

        {/* Security */}
        <div className="min-w-0 lg:col-span-6">
          <Panel className="h-full">
            <PanelHeader
              icon={LockKeyhole}
              title="Security"
              description="Protect administrator accounts and control audit data retention."
            />
            <PanelBody className="flex flex-col gap-4 pt-3">
              <SettingSwitch
                label="Two-factor authentication for administrators"
                hint="Require a one-time code in addition to the password when signing in to the admin portal."
                checked={settings.twoFactor}
                onChange={(checked) => update('twoFactor', checked)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-session" className="text-[13px]">
                    Session timeout
                  </Label>
                  <NativeSelect
                    id="settings-session"
                    value={settings.sessionTimeout}
                    onChange={(event) => update('sessionTimeout', event.target.value)}
                  >
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">60 minutes</option>
                  </NativeSelect>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-audit" className="text-[13px]">
                    Audit log retention
                  </Label>
                  <NativeSelect
                    id="settings-audit"
                    value={settings.auditRetention}
                    onChange={(event) => update('auditRetention', event.target.value)}
                  >
                    <option value="30">30 days</option>
                    <option value="90">90 days</option>
                    <option value="180">180 days</option>
                    <option value="365">365 days</option>
                  </NativeSelect>
                </div>
              </div>
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                Administrator sessions end after {settings.sessionTimeout} minutes of inactivity.
                Verification decisions are kept for {settings.auditRetention} days.
              </p>
            </PanelBody>
          </Panel>
        </div>

        {/* Danger zone */}
        <div className="min-w-0 lg:col-span-12">
          <Panel className="border-destructive/30">
            <PanelHeader
              icon={ShieldAlert}
              title="Demo data management"
              description="Reset the prototype back to its original sample dataset."
            />
            <PanelFooter className="border-destructive/20 bg-danger-soft/50">
              <div>
                <p className="text-[13px] font-medium text-foreground">Reset demo data</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Clears session changes such as favorites, saved comparisons, edited records and
                  these settings, then reloads the demo workspace.
                </p>
              </div>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setResetOpen(true)}
                className="h-9 rounded-xl px-3.5 text-[13px]"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Reset demo data
              </Button>
            </PanelFooter>
          </Panel>
        </div>
      </div>

      {/* Sticky save bar when dirty */}
      {dirty && (
        <div className="no-print sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-xl backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-muted-foreground">
            You have unsaved changes to platform settings.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={discard}
              className="inline-flex h-9 items-center rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={saveAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Save className="size-4" aria-hidden="true" />
              Save changes
            </button>
          </div>
        </div>
      )}

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">Reset demo data?</DialogTitle>
            <DialogDescription className="leading-relaxed">
              This clears all changes made during this session — favorites, saved comparisons,
              edited records and settings — and reloads the prototype with its original sample
              dataset. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetOpen(false)}
              className="h-9 rounded-xl px-3.5 text-[13px]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={resetDemoData}
              className="h-9 rounded-xl bg-destructive px-3.5 text-[13px] text-white hover:bg-destructive/90"
            >
              Reset demo data
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
