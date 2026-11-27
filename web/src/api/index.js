import { createApiClient } from './client'
import { useAuthStore } from '../stores/auth'

// The store is resolved lazily so Pinia is guaranteed to be active when a request is made.
export const api = createApiClient({
    getToken: () => useAuthStore().token,
    onUnauthorized: () => useAuthStore().signOut()
})
