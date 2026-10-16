import { describe, expect, it, vi } from 'vitest'
import { createAuth } from '../src/index.js'

describe('createAuth', () => {
  it('matches permissions and roles in some or every mode', () => {
    const auth = createAuth({
      initialSession: {
        roles: ['operator'],
        permissions: ['system:user:query', 'system:user:create']
      }
    })

    expect(auth.hasPermission('system:user:query')).toBe(true)
    expect(auth.hasPermission(['system:user:delete', 'system:user:create'])).toBe(true)
    expect(auth.hasPermission(['system:user:delete', 'system:user:create'], 'every')).toBe(false)
    expect(auth.hasRole('operator')).toBe(true)
    expect(auth.hasRole(['operator', 'admin'])).toBe(true)
    expect(auth.hasRole(['operator', 'admin'], 'every')).toBe(false)
  })

  it('supports wildcard permissions and super roles', () => {
    const wildcard = createAuth({
      initialSession: { roles: [], permissions: ['*:*:*'] }
    })
    const superRole = createAuth({
      initialSession: { roles: ['super_admin'], permissions: [] }
    })

    expect(wildcard.hasPermission('system:user:delete')).toBe(true)
    expect(superRole.hasRole('admin')).toBe(true)
  })

  it('copies sessions and notifies subscribers', () => {
    const source = { roles: ['viewer'], permissions: ['system:user:query'] }
    const auth = createAuth({ initialSession: source })
    const listener = vi.fn()

    source.roles.push('admin')
    expect(auth.session?.roles).toEqual(['viewer'])

    const unsubscribe = auth.subscribe(listener)
    auth.setSession({ roles: ['admin'], permissions: ['system:user:create'] })
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
    auth.setSession(null)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('allows canAccess to be called without a receiver and validates route metadata', () => {
    const { canAccess } = createAuth({
      initialSession: { roles: ['admin'], permissions: ['system:user:query'] }
    })

    expect(canAccess({ meta: { permissions: ['system:user:query'], roles: ['admin'] } })).toBe(true)
    expect(canAccess({ meta: { permissions: ['system:user:delete'] } })).toBe(false)
    expect(() => canAccess({ meta: { permissions: 42 } })).toThrow(
      'Route meta "permissions" must be a string or an array of strings'
    )
  })
})
