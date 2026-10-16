import type { AuthController, AuthOptions, AuthSession, MatchMode, PermissionValue } from './types'

function asList(value: PermissionValue): readonly string[] {
  return typeof value === 'string' ? [value] : value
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
    hasPermission(value, mode = 'some') {
      return match(state?.permissions ?? [], value, mode, wildcardPermission)
    },
    hasRole(value, mode = 'some') {
      const roles = state?.roles ?? []
      return roles.includes(superRole) || match(roles, value, mode)
    },
    canAccess(route) {
      const meta = route.meta ?? {}
      const permission = meta.permissions as PermissionValue | undefined
      const roles = meta.roles as PermissionValue | undefined
      return (!permission || this.hasPermission(permission)) && (!roles || this.hasRole(roles))
    }
  }
}

function copySession(session: AuthSession | null): AuthSession | null {
  return session
    ? { userId: session.userId, roles: [...session.roles], permissions: [...session.permissions] }
    : null
}
