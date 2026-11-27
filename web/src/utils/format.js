const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value) {
    return UUID_PATTERN.test(String(value ?? ''))
}

export function formatHours(value) {
    if (value === null || value === undefined) {
        return '—'
    }

    return `${Number(value).toFixed(2)} h`
}

/** The API groups records by UTC day, so dates sent to it are UTC dates (yyyy-MM-dd). */
export function todayUtc(now = new Date()) {
    return now.toISOString().slice(0, 10)
}

export function daysAgoUtc(days, now = new Date()) {
    return todayUtc(new Date(now.getTime() - days * 24 * 60 * 60 * 1000))
}

export function formatDateTime(isoUtc) {
    return isoUtc ? new Date(isoUtc).toLocaleString() : '—'
}

export function shortId(id) {
    return String(id ?? '').slice(0, 8)
}

/** Reads the claims of a JWT without verifying it. Only for display; the API validates the token. */
export function decodeJwtPayload(token) {
    try {
        const part = token.split('.')[1]
        const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')

        return JSON.parse(atob(padded))
    } catch {
        return null
    }
}

export function isTokenExpired(token, nowMs = Date.now()) {
    const payload = decodeJwtPayload(token)

    if (!payload) {
        return true
    }

    return typeof payload.exp === 'number' && payload.exp * 1000 <= nowMs
}
