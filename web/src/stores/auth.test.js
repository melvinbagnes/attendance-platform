import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { FAR_FUTURE_EXP, makeToken } from '../test/helpers'
import { useAuthStore } from './auth'

describe('auth store', () => {
    beforeEach(() => {
        sessionStorage.clear()
        setActivePinia(createPinia())
    })

    it('starts signed out', () => {
        const auth = useAuthStore()

        expect(auth.isAuthenticated).toBe(false)
        expect(auth.tenantId).toBeNull()
    })

    it('exposes the tenant from the token and persists the session', () => {
        const auth = useAuthStore()

        auth.setSession(makeToken({ tenant_id: 'tenant-1', exp: FAR_FUTURE_EXP }), 'demo')

        expect(auth.isAuthenticated).toBe(true)
        expect(auth.tenantId).toBe('tenant-1')

        // A new store instance (e.g. after a page reload) restores the session.
        setActivePinia(createPinia())

        expect(useAuthStore().userName).toBe('demo')
        expect(useAuthStore().isAuthenticated).toBe(true)
    })

    it('treats an expired token as signed out', () => {
        const auth = useAuthStore()

        auth.setSession(makeToken({ tenant_id: 'tenant-1', exp: 1 }), 'demo')

        expect(auth.isAuthenticated).toBe(false)
    })

    it('clears the session on sign out', () => {
        const auth = useAuthStore()

        auth.setSession(makeToken({ tenant_id: 'tenant-1', exp: FAR_FUTURE_EXP }), 'demo')
        auth.signOut()

        expect(auth.token).toBeNull()
        expect(sessionStorage.getItem('attendance.session')).toBeNull()
    })
})
