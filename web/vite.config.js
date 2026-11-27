import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// In development the API runs on :8080 (see the multitenant-attendance-api README).
const apiTarget = process.env.API_TARGET ?? 'http://localhost:8080'

export default defineConfig({
    plugins: [vue()],
    server: {
        port: 5173,
        proxy: {
            '/api': apiTarget,
            '/dev': apiTarget,
            '/health': apiTarget
        }
    },
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.js'],
        server: {
            deps: {
                inline: ['vuetify']
            }
        }
    }
})
