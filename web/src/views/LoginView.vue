<template>
    <v-container class="fill-height" fluid>
        <v-row justify="center" align="center">
            <v-col cols="12" sm="8" md="5" lg="4">
                <v-card class="pa-4">
                    <v-card-title>Sign in (demo)</v-card-title>
                    <v-card-subtitle class="text-wrap">
                        Requests a development token for a tenant. A real deployment would use an identity provider.
                    </v-card-subtitle>

                    <v-form ref="form" @submit.prevent="submit">
                        <v-card-text>
                            <v-select
                                v-model="preset"
                                :items="TENANT_PRESETS"
                                item-title="title"
                                item-value="id"
                                label="Demo tenant"
                                @update:model-value="tenantId = $event"
                            />
                            <v-text-field v-model="tenantId" label="Tenant ID" :rules="[rules.uuid]" />
                            <v-text-field v-model="userName" label="User name" :rules="[rules.required]" />
                            <v-alert v-if="error" type="error" variant="tonal" density="compact">
                                {{ error }}
                            </v-alert>
                        </v-card-text>
                        <v-card-actions>
                            <v-btn type="submit" color="primary" variant="flat" block :loading="loading">Sign in</v-btn>
                        </v-card-actions>
                    </v-form>
                </v-card>
            </v-col>
        </v-row>
    </v-container>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import { TENANT_PRESETS } from '../constants'
import { useAuthStore } from '../stores/auth'
import { required, uuid } from '../utils/rules'

const router = useRouter()
const auth = useAuthStore()

const rules = { required, uuid }
const form = ref(null)
const preset = ref(TENANT_PRESETS[0].id)
const tenantId = ref(TENANT_PRESETS[0].id)
const userName = ref('demo-user')
const loading = ref(false)
const error = ref('')

async function submit() {
    error.value = ''

    const { valid } = await form.value.validate()

    if (!valid) {
        return
    }

    loading.value = true

    try {
        const name = userName.value.trim()
        const result = await api.createDevToken(tenantId.value, name)

        auth.setSession(result.accessToken, name)
        await router.push({ name: 'attendance' })
    } catch (e) {
        error.value =
            e.status === 404
                ? 'The demo token endpoint is not available. The API must run in the Development environment.'
                : e.message
    } finally {
        loading.value = false
    }
}
</script>
