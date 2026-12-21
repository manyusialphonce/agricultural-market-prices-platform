export type Role = 'farmer' | 'buyer' | 'administrator'

export const ROLE_HOME: Record<Role, string> = {
  farmer: '/farmer/dashboard',
  buyer: '/buyer/dashboard',
  administrator: '/admin/dashboard',
}

export const ROLE_LABEL: Record<Role, string> = {
  farmer: 'Farmer',
  buyer: 'Buyer',
  administrator: 'Administrator',
}

export const PUBLIC_ROLES: Role[] = ['farmer', 'buyer']

export function normalizeRole(value: unknown): Role | null {
  if (value === 'farmer') return 'farmer'
  if (value === 'buyer') return 'buyer'
  if (value === 'administrator' || value === 'admin') return 'administrator'
  return null
}

export function roleHome(role: Role | null | undefined) {
  return role ? ROLE_HOME[role] : '/login'
}
