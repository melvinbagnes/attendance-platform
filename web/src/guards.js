/**
 * Route guard: signed-out users can only see public routes, and signed-in users skip the login page.
 * Returns `true` to continue or a route location to redirect to.
 */
export function authGuard(to, auth) {
    const isPublic = to.meta?.public === true

    if (!auth.isAuthenticated && !isPublic) {
        return { name: 'login' }
    }

    if (auth.isAuthenticated && to.name === 'login') {
        return { name: 'attendance' }
    }

    return true
}
