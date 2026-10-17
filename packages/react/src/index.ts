import { useSyncExternalStore } from 'react'
import type { AuthController, AuthSession } from '@craun718/yudao-auth-module'

export type ReactAuthController = Omit<AuthController, 'session'> & { readonly session: AuthSession | null }

/** Subscribe a React component to session changes while retaining the core controller methods. */
export function useAuth(auth: AuthController): ReactAuthController {
  const session = useSyncExternalStore(auth.subscribe, auth.getSnapshot, auth.getSnapshot)
  return { ...auth, session }
}
