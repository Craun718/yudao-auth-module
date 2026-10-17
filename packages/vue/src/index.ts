import type { App, ComputedRef, Directive, DirectiveBinding, InjectionKey } from 'vue'
import { computed, getCurrentScope, inject, onScopeDispose, shallowRef } from 'vue'
import type { Router } from 'vue-router'
import { createAuth } from '@craun718/yudao-auth-module'
import type { AuthController, AuthPluginOptions, AuthSession, PermissionValue } from '@craun718/yudao-auth-module'

export type VueAuthController = Omit<AuthController, 'session'> & { readonly session: ComputedRef<AuthSession | null> }

export const authKey: InjectionKey<AuthController> = Symbol('auth-module')

type DirectiveState = {
  check: (value: PermissionValue) => boolean
  originalDisplay: string
  unsubscribe: () => void
  value: PermissionValue
}

const directiveStates = new WeakMap<HTMLElement, DirectiveState>()

function isPermissionValue(value: unknown): value is PermissionValue {
  return typeof value === 'string' || (Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string'))
}

function requiredValue(binding: DirectiveBinding<PermissionValue>): PermissionValue {
  if (isPermissionValue(binding.value)) return binding.value
  throw new Error('v-permission/v-role requires a permission or role string/list')
}

function applyVisibility(el: HTMLElement, state: DirectiveState): void {
  el.style.display = state.check(state.value) ? state.originalDisplay : 'none'
}

export function createAuthPlugin(options: AuthPluginOptions = {}) {
  const { routePermissionKey = 'permissions', routeRoleKey = 'roles', ...coreOptions } = options
  const auth = createAuth(coreOptions)

  const mountDirective = (
    el: HTMLElement,
    binding: DirectiveBinding<PermissionValue>,
    check: (value: PermissionValue) => boolean
  ): void => {
    const state: DirectiveState = {
      check,
      originalDisplay: el.style.display,
      unsubscribe: () => undefined,
      value: requiredValue(binding)
    }
    state.unsubscribe = auth.subscribe(() => applyVisibility(el, state))
    directiveStates.set(el, state)
    applyVisibility(el, state)
  }

  const updateDirective = (el: HTMLElement, binding: DirectiveBinding<PermissionValue>): void => {
    const state = directiveStates.get(el)
    if (!state) return
    state.value = requiredValue(binding)
    applyVisibility(el, state)
  }

  const unmountDirective = (el: HTMLElement): void => {
    const state = directiveStates.get(el)
    if (!state) return
    state.unsubscribe()
    el.style.display = state.originalDisplay
    directiveStates.delete(el)
  }

  const permissionDirective: Directive<HTMLElement, PermissionValue> = {
    mounted: (el, binding) => mountDirective(el, binding, (value) => auth.hasPermission(value)),
    updated: updateDirective,
    unmounted: unmountDirective
  }

  const roleDirective: Directive<HTMLElement, PermissionValue> = {
    mounted: (el, binding) => mountDirective(el, binding, (value) => auth.hasRole(value)),
    updated: updateDirective,
    unmounted: unmountDirective
  }

  return {
    auth,
    install(app: App, router?: Router) {
      app.provide(authKey, auth)
      app.config.globalProperties.$auth = auth
      app.directive('permission', permissionDirective)
      app.directive('role', roleDirective)

      router?.beforeEach((to) => {
        const permission = to.meta[routePermissionKey] as PermissionValue | undefined
        const roles = to.meta[routeRoleKey] as PermissionValue | undefined
        if (permission && !auth.hasPermission(permission)) return { name: 'forbidden' }
        if (roles && !auth.hasRole(roles)) return { name: 'forbidden' }
        return true
      })
    }
  }
}

export function useAuth(): VueAuthController {
  const auth = inject(authKey)
  if (!auth) throw new Error('Auth module is not installed. Call app.use(authPlugin).')
  const sessionState = shallowRef<AuthSession | null>(auth.session)
  const unsubscribe = auth.subscribe(() => {
    sessionState.value = auth.session
  })
  if (getCurrentScope()) onScopeDispose(unsubscribe)

  return { ...auth, session: computed(() => sessionState.value) }
}
