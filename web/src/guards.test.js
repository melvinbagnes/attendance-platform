import { describe, expect, it } from 'vitest'
import { authGuard } from './guards'

const signedIn = { isAuthenticated: true }
const signedOut = { isAuthenticated: false }

describe('authGuard', () => {
    it('redirects signed-out users to login', () => {
        expect(authGuard({ name: 'employees', meta: {} }, signedOut)).toEqual({ name: 'login' })
    })

    it('lets signed-out users see public routes', () => {
        expect(authGuard({ name: 'login', meta: { public: true } }, signedOut)).toBe(true)
    })

    it('sends signed-in users away from login', () => {
        expect(authGuard({ name: 'login', meta: { public: true } }, signedIn)).toEqual({ name: 'attendance' })
    })

    it('lets signed-in users through', () => {
        expect(authGuard({ name: 'report', meta: {} }, signedIn)).toBe(true)
    })
})
