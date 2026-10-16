import {
  createApp,
  defineComponent,
  h,
  nextTick,
  resolveDirective,
  watchEffect,
  withDirectives
} from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAuthPlugin, useAuth } from '../src/index.js'

const mountedApps: Array<{ unmount: () => void; container: HTMLDivElement }> = []

afterEach(() => {
  for (const { unmount, container } of mountedApps.splice(0)) {
    unmount()
    container.remove()
  }
})

describe('Vue auth adapter', () => {
  it('updates v-permission elements when the session changes', async () => {
    const plugin = createAuthPlugin()
    const container = document.createElement('div')
    document.body.append(container)

    const app = createApp(
      defineComponent({
        setup() {
          return () =>
            withDirectives(h('button', { id: 'create-user' }, 'Create user'), [
              [resolveDirective('permission')!, 'system:user:create']
            ])
        }
      })
    )
    app.use(plugin)
    app.mount(container)
    mountedApps.push({ unmount: () => app.unmount(), container })

    const button = container.querySelector<HTMLButtonElement>('#create-user')
    expect(button).not.toBeNull()
    expect(button?.style.display).toBe('none')

    plugin.auth.setSession({
      roles: ['admin'],
      permissions: ['system:user:create']
    })
    await nextTick()
    expect(button?.style.display).toBe('')

    plugin.auth.setSession(null)
    await nextTick()
    expect(button?.style.display).toBe('none')
  })

  it('exposes a readonly reactive session ref', async () => {
    const plugin = createAuthPlugin()
    const observed = vi.fn<(session: string | number | null) => void>()
    const container = document.createElement('div')
    document.body.append(container)

    const app = createApp(
      defineComponent({
        setup() {
          const { session } = useAuth()
          watchEffect(() => observed(session.value?.userId ?? null))
          return () => h('div', session.value?.userId ?? 'guest')
        }
      })
    )
    app.use(plugin)
    app.mount(container)
    mountedApps.push({ unmount: () => app.unmount(), container })

    expect(container.textContent).toBe('guest')
    plugin.auth.setSession({ userId: 7, roles: [], permissions: [] })
    await nextTick()
    expect(container.textContent).toBe('7')
    expect(observed).toHaveBeenLastCalledWith(7)
  })
})
