import { isUuid } from './format'

// Vuetify validation rules: return true when valid, otherwise the error message.
export const required = (value) => Boolean(value && String(value).trim()) || 'Required'

export const maxLength = (max) => (value) => String(value ?? '').length <= max || `At most ${max} characters`

export const uuid = (value) => isUuid(value) || 'Must be a valid UUID'
