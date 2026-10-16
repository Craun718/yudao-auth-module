import type { App, DirectiveBinding, InjectionKey } from 'vue'
import { inject } from 'vue'
import type { Router } from 'vue-router'
import { createAuth } from './auth'
import type { AuthController, AuthPluginOptions, PermissionValue } from './types'

export const authKey: InjectionKey<AuthController> = Symbol('auth-module')

function authFrom(el: HTMLElement): AuthController | undefined {
  // Directives resolve the singleton registered during plugin installation.
  return (el as HTMLElement & { __authController?: AuthController }).__authController
}

function requiredValue(binding: DirectiveBinding<PermissionValue>): PermissionValue {
  if (typeof binding.value === 'string' || (Array.isArray(binding.value) && binding.value.length > 0)) {
    return binding.value
  }
  throw new Error('v-permission/v-role requires a permission or role string/list')
}

export function createAuthPlugin(options: AuthPluginOptions = {}) {
  const { routePermissionKey = 'permissions', routeRoleKey = 'roles', ...coreOptions } = options
  const auth = createAuth(coreOptions)

  return {
    auth,
    install(app: App, router?: Router) {
      app.provide(authKey, auth)
      app.config.globalProperties.$auth = auth
      const permissionDirective = (el: HTMLElement, binding: DirectiveBinding<PermissionValue>) => {
        el.__authController = auth
        if (!auth.hasPermission(requiredValue(binding))) el.remove()
      }
      const roleDirective = (el: HTMLElement, binding: DirectiveBinding<PermissionValue>) => {
        el.__authController = auth
        if (!auth.hasRole(requiredValue(binding))) el.remove()
      }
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

export function useAuth(): AuthController {
  const auth = inject(authKey)
  if (!auth) throw new Error('Auth module is not installed. Call app.use(authPlugin).')
  return auth
}
