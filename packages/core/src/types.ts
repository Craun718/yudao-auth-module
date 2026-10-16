export type AuthSession = {
  userId?: string | number
  roles: readonly string[]
  permissions: readonly string[]
}

export type AuthOptions = {
  /** Permission string that grants every permission. Defaults to '*:*:*'. */
  wildcardPermission?: string
  /** Role that grants every role check. Defaults to 'super_admin'. */
  superRole?: string
  initialSession?: AuthSession | null
}

export type PermissionValue = string | readonly string[]
export type MatchMode = 'some' | 'every'

export type AuthController = {
  readonly session: AuthSession | null
  subscribe(listener: () => void): () => void
  getSnapshot(): AuthSession | null
  setSession(session: AuthSession | null): void
  hasPermission(value: PermissionValue, mode?: MatchMode): boolean
  hasRole(value: PermissionValue, mode?: MatchMode): boolean
  canAccess(route: { meta?: Record<string, unknown> }): boolean
}

export type AuthPluginOptions = AuthOptions & {
  /** Name of the route meta field containing required permission(s). Default: 'permissions'. */
  routePermissionKey?: string
  /** Name of the route meta field containing required role(s). Default: 'roles'. */
  routeRoleKey?: string
}
