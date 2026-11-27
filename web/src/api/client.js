/** Error raised for any non-2xx response. `message` prefers the API's RFC 7807 `detail`. */
export class ApiError extends Error {
    constructor(status, title, detail) {
        super(detail || title || `Request failed (${status})`)
        this.name = 'ApiError'
        this.status = status
        this.title = title
    }
}

function buildUrl(path, query) {
    const params = new URLSearchParams()

    for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined && value !== null && value !== '') {
            params.set(key, String(value))
        }
    }

    const search = params.toString()

    return search ? `${path}?${search}` : path
}

function validationMessage(errors) {
    if (!errors) {
        return undefined
    }

    return Object.values(errors).flat().join(' ')
}

async function toApiError(response) {
    let problem = null

    try {
        problem = await response.json()
    } catch {
        problem = null
    }

    return new ApiError(
        response.status,
        problem?.title ?? response.statusText,
        problem?.detail ?? validationMessage(problem?.errors)
    )
}

/**
 * Small typed-by-convention wrapper over the attendance API.
 * Dependencies are injected so it can be tested without a browser or a server.
 */
export function createApiClient({
    getToken = () => null,
    onUnauthorized = () => {},
    fetchImpl = (...args) => fetch(...args)
} = {}) {
    async function request(method, path, { query, body } = {}) {
        const headers = { Accept: 'application/json' }
        const token = getToken()

        if (token) {
            headers.Authorization = `Bearer ${token}`
        }

        if (body !== undefined) {
            headers['Content-Type'] = 'application/json'
        }

        const response = await fetchImpl(buildUrl(path, query), {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body)
        })

        if (response.status === 401) {
            onUnauthorized()
            throw new ApiError(401, 'Unauthorized', 'Your session has expired. Sign in again.')
        }

        if (!response.ok) {
            throw await toApiError(response)
        }

        if (response.status === 204) {
            return null
        }

        return response.json()
    }

    return {
        createDevToken: (tenantId, userName) => request('POST', '/dev/token', { body: { tenantId, userName } }),
        listEmployees: () => request('GET', '/api/employees'),
        createEmployee: (employeeNumber, fullName) =>
            request('POST', '/api/employees', { body: { employeeNumber, fullName } }),
        deactivateEmployee: (id) => request('POST', `/api/employees/${id}/deactivate`),
        clockIn: (employeeId, note) =>
            request('POST', '/api/attendance/clock-in', { body: { employeeId, note: note || null } }),
        clockOut: (employeeId) => request('POST', '/api/attendance/clock-out', { body: { employeeId } }),
        listAttendance: ({ employeeId, from, to } = {}) =>
            request('GET', '/api/attendance', { query: { employeeId, from, to } }),
        dailyReport: (date) => request('GET', '/api/reports/daily', { query: { date } })
    }
}
