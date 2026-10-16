import type { AuthController, AuthOptions, AuthSession, MatchMode, PermissionValue } from './types.js'

function asList(value: PermissionValue): readonly string[] {
  return typeof value === 'string' ? [value] : value
}

function readMetaValue(meta: Record<string, unknown>, key: string): PermissionValue | undefined {
  const value = meta[key]
  if (value === undefined) return undefined
  if (typeof value === 'string') return value
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value
  throw new TypeError(`Route meta "${key}" must be a string or an array of strings`)
}

export function createAuth(options: AuthOptions = {}): AuthController {
  const wildcardPermission = options.wildcardPermission ?? '*:*:*'
  const superRole = options.superRole ?? 'super_admin'
  let state: AuthSession | null = copySession(options.initialSession ?? null)
  const listeners = new Set<() => void>()

  const match = (owned: readonly string[], required: PermissionValue, mode: MatchMode, wildcard?: string) => {
    const wanted = asList(required)
    if (wanted.length === 0) return false
    const has = (key: string) => owned.includes(key) || (wildcard !== undefined && owned.includes(wildcard))
    return mode === 'every' ? wanted.every(has) : wanted.some(has)
  }

  const hasPermission = (value: PermissionValue, mode: MatchMode = 'some') =>
    match(state?.permissions ?? [], value, mode, wildcardPermission)

  const hasRole = (value: PermissionValue, mode: MatchMode = 'some') => {
    const roles = state?.roles ?? []
    return roles.includes(superRole) || match(roles, value, mode)
  }

  return {
    get session() { return state },
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setSession(session) {
      state = copySession(session)
      listeners.forEach((listener) => listener())
    },
    hasPermission,
    hasRole,
    canAccess(route) {
      const meta = route.meta ?? {}
      const permission = readMetaValue(meta, 'permissions')
      const roles = readMetaValue(meta, 'roles')
      return (!permission || hasPermission(permission)) && (!roles || hasRole(roles))
    }
  }
}

function copySession(session: AuthSession | null): AuthSession | null {
  return session
    ? { userId: session.userId, roles: [...session.roles], permissions: [...session.permissions] }
    : null
}
