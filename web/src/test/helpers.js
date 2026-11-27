function base64Url(value) {
    return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

/** Builds an unsigned JWT-shaped string; enough for code that only reads the claims. */
export function makeToken(claims) {
    return `${base64Url({ alg: 'none' })}.${base64Url(claims)}.signature`
}

export const FAR_FUTURE_EXP = 4102444800 // 2100-01-01 in seconds
