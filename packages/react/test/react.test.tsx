import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAuth } from '@craun718/yudao-auth-module'
import { useAuth } from '../src/index.js'

describe('React auth adapter', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    container.remove()
  })

  it('rerenders consumers when the session changes', async () => {
    const auth = createAuth()

    function Probe() {
      const currentAuth = useAuth(auth)
      return createElement(
        'span',
        null,
        currentAuth.hasPermission('system:user:create') ? 'allowed' : 'denied'
      )
    }

    await act(async () => {
      root.render(createElement(Probe))
    })
    expect(container.textContent).toBe('denied')

    await act(async () => {
      auth.setSession({
        roles: ['admin'],
        permissions: ['system:user:create']
      })
    })
    expect(container.textContent).toBe('allowed')
  })
})
