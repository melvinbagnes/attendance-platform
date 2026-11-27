import { defineStore } from 'pinia'
import { decodeJwtPayload, isTokenExpired } from '../utils/format'

const STORAGE_KEY = 'attendance.session'

function load() {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY)

        return raw ? JSON.parse(raw) : null
    } catch {
        return null
    }
}

function save(session) {
    try {
        if (session) {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
        } else {
            sessionStorage.removeItem(STORAGE_KEY)
        }
    } catch {
        // Storage can be unavailable (private mode); the session then lasts until the page reloads.
    }
}

export const useAuthStore = defineStore('auth', {
    state: () => {
        const saved = load()

        return {
            token: saved?.token ?? null,
            userName: saved?.userName ?? ''
        }
    },
    getters: {
        isAuthenticated: (state) => Boolean(state.token) && !isTokenExpired(state.token),
        tenantId: (state) => decodeJwtPayload(state.token ?? '')?.tenant_id ?? null
    },
    actions: {
        setSession(token, userName) {
            this.token = token
            this.userName = userName
            save({ token, userName })
        },
        signOut() {
            this.token = null
            this.userName = ''
            save(null)
        }
    }
})
