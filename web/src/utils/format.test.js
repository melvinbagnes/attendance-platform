import { describe, expect, it } from 'vitest'
import { FAR_FUTURE_EXP, makeToken } from '../test/helpers'
import {
    daysAgoUtc,
    decodeJwtPayload,
    formatHours,
    isTokenExpired,
    isUuid,
    shortId,
    todayUtc
} from './format'

describe('format helpers', () => {
    it('formats hours to two decimals and shows a dash for missing values', () => {
        expect(formatHours(7.5)).toBe('7.50 h')
        expect(formatHours(null)).toBe('—')
        expect(formatHours(undefined)).toBe('—')
    })

    it('uses UTC dates', () => {
        const now = new Date('2026-03-01T23:30:00Z')

        expect(todayUtc(now)).toBe('2026-03-01')
        expect(daysAgoUtc(7, now)).toBe('2026-02-22')
    })

    it('validates UUIDs', () => {
        expect(isUuid('11111111-1111-1111-1111-111111111111')).toBe(true)
        expect(isUuid('not-a-uuid')).toBe(false)
        expect(isUuid(undefined)).toBe(false)
    })

    it('shortens ids', () => {
        expect(shortId('11111111-1111-1111-1111-111111111111')).toBe('11111111')
        expect(shortId(null)).toBe('')
    })
})

describe('jwt helpers', () => {
    it('decodes claims', () => {
        const token = makeToken({ tenant_id: 'abc', exp: FAR_FUTURE_EXP })

        expect(decodeJwtPayload(token)).toMatchObject({ tenant_id: 'abc' })
    })

    it('returns null for malformed tokens', () => {
        expect(decodeJwtPayload('garbage')).toBeNull()
    })

    it('detects expired and malformed tokens', () => {
        const nowMs = Date.UTC(2026, 0, 1)

        expect(isTokenExpired(makeToken({ exp: FAR_FUTURE_EXP }), nowMs)).toBe(false)
        expect(isTokenExpired(makeToken({ exp: Math.floor(nowMs / 1000) - 10 }), nowMs)).toBe(true)
        expect(isTokenExpired('garbage', nowMs)).toBe(true)
    })
})
