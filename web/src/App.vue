<template>
    <v-app>
        <v-app-bar v-if="auth.isAuthenticated" color="primary" density="comfortable">
            <v-app-bar-title>Attendance</v-app-bar-title>
            <v-btn :to="{ name: 'attendance' }" variant="text">Clock</v-btn>
            <v-btn :to="{ name: 'employees' }" variant="text">Employees</v-btn>
            <v-btn :to="{ name: 'report' }" variant="text">Daily report</v-btn>
            <v-spacer />
            <v-chip class="mr-2" label>Tenant {{ shortId(auth.tenantId) }}</v-chip>
            <v-btn variant="outlined" @click="auth.signOut()">Sign out</v-btn>
        </v-app-bar>

        <v-main>
            <router-view />
        </v-main>

        <v-snackbar v-model="notification.show" :color="notification.color" :timeout="4000">
            {{ notification.text }}
        </v-snackbar>
    </v-app>
</template>

<script setup>
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import { notification } from './notify'
import { useAuthStore } from './stores/auth'
import { shortId } from './utils/format'

const auth = useAuthStore()
const router = useRouter()

// A 401 from the API (or signing out) clears the session; send the user back to the login page.
watch(
    () => auth.isAuthenticated,
    (signedIn) => {
        if (!signedIn && router.currentRoute.value.name !== 'login') {
            router.push({ name: 'login' })
        }
    }
)
</script>
