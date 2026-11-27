import { describe, expect, it, vi } from 'vitest'
import { ApiError, createApiClient } from './client'

function json(body, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function setup(response, options = {}) {
    const fetchImpl = vi.fn().mockResolvedValue(response)
    const client = createApiClient({ fetchImpl, ...options })

    return { fetchImpl, client }
}

describe('api client', () => {
    it('sends the bearer token and JSON body', async () => {
        const { client, fetchImpl } = setup(json({ id: '1' }, 201), { getToken: () => 'abc' })

        await client.createEmployee('E-001', 'Ada Lovelace')

        const [url, init] = fetchImpl.mock.calls[0]

        expect(url).toBe('/api/employees')
        expect(init.method).toBe('POST')
        expect(init.headers.Authorization).toBe('Bearer abc')
        expect(JSON.parse(init.body)).toEqual({ employeeNumber: 'E-001', fullName: 'Ada Lovelace' })
    })

    it('omits the Authorization header when there is no token', async () => {
        const { client, fetchImpl } = setup(json({ accessToken: 't', tenantId: 'x' }))

        await client.createDevToken('x', 'demo')

        expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBeUndefined()
    })

    it('builds the query string and skips empty values', async () => {
        const { client, fetchImpl } = setup(json([]))

        await client.listAttendance({ employeeId: undefined, from: '2026-01-01', to: '' })

        expect(fetchImpl.mock.calls[0][0]).toBe('/api/attendance?from=2026-01-01')
    })

    it('sends a null note when none is given', async () => {
        const { client, fetchImpl } = setup(json({}))

        await client.clockIn('emp-1', '')

        expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({ employeeId: 'emp-1', note: null })
    })

    it('returns null for 204 responses', async () => {
        const { client } = setup(new Response(null, { status: 204 }))

        await expect(client.deactivateEmployee('emp-1')).resolves.toBeNull()
    })

    it('surfaces the ProblemDetails detail on errors', async () => {
        const { client } = setup(json({ status: 409, title: 'Conflict', detail: 'Already clocked in.' }, 409))

        await expect(client.clockIn('emp-1')).rejects.toMatchObject({
            name: 'ApiError',
            status: 409,
            message: 'Already clocked in.'
        })
    })

    it('joins validation errors when there is no detail', async () => {
        const { client } = setup(json({ title: 'Validation', errors: { FullName: ['Too long.'] } }, 400))

        await expect(client.createEmployee('E-1', 'x')).rejects.toThrow('Too long.')
    })

    it('falls back to the status text when the body is not JSON', async () => {
        const { client } = setup(new Response('boom', { status: 500, statusText: 'Server Error' }))

        const error = await client.listEmployees().catch((e) => e)

        expect(error).toBeInstanceOf(ApiError)
        expect(error.status).toBe(500)
        expect(error.message).toBe('Server Error')
    })

    it('calls onUnauthorized and throws on 401', async () => {
        const onUnauthorized = vi.fn()
        const { client } = setup(new Response(null, { status: 401 }), { onUnauthorized })

        await expect(client.listEmployees()).rejects.toMatchObject({ status: 401 })
        expect(onUnauthorized).toHaveBeenCalledOnce()
    })
})
