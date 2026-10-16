import { readonly, shallowRef } from 'vue'
import type { AuthController, AuthOptions, AuthSession, MatchMode, PermissionValue } from './types'

function asList(value: PermissionValue): readonly string[] {
  return typeof value === 'string' ? [value] : value
}

export function createAuth(options: AuthOptions = {}): AuthController {
  const wildcardPermission = options.wildcardPermission ?? '*:*:*'
  const superRole = options.superRole ?? 'super_admin'
  const state = shallowRef<AuthSession | null>(options.initialSession ?? null)

  const match = (owned: readonly string[], required: PermissionValue, mode: MatchMode, wildcard?: string) => {
    const wanted = asList(required)
    if (wanted.length === 0) return false
    const has = (key: string) => owned.includes(key) || (wildcard !== undefined && owned.includes(wildcard))
    return mode === 'every' ? wanted.every(has) : wanted.some(has)
  }

  return {
    session: readonly(state),
    setSession(session) {
      state.value = session
        ? { userId: session.userId, roles: [...session.roles], permissions: [...session.permissions] }
        : null
    },
    hasPermission(value, mode = 'some') {
      return match(state.value?.permissions ?? [], value, mode, wildcardPermission)
    },
    hasRole(value, mode = 'some') {
      const roles = state.value?.roles ?? []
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
