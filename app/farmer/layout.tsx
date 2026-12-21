import { AppShell } from '@/components/app-shell'
import { CURRENT_FARMER } from '@/lib/data'

export default function FarmerLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      portal="farmer"
      user={{
        name: CURRENT_FARMER.name,
        role: 'Farmer · Mufindi, Iringa',
        email: CURRENT_FARMER.email,
      }}
    >
      {children}
    </AppShell>
  )
}
