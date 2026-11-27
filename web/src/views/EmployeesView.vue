<template>
    <v-container>
        <v-card>
            <v-card-title class="d-flex align-center">
                <span>Employees</span>
                <v-spacer />
                <v-btn color="primary" variant="flat" @click="openDialog">Add employee</v-btn>
            </v-card-title>

            <v-progress-linear v-if="loading" indeterminate />

            <v-table>
                <thead>
                    <tr>
                        <th>Number</th>
                        <th>Name</th>
                        <th>Status</th>
                        <th class="text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="employee in employees" :key="employee.id">
                        <td>{{ employee.employeeNumber }}</td>
                        <td>{{ employee.fullName }}</td>
                        <td>
                            <v-chip size="small" :color="employee.isActive ? 'success' : 'grey'">
                                {{ employee.isActive ? 'Active' : 'Inactive' }}
                            </v-chip>
                        </td>
                        <td class="text-right">
                            <v-btn
                                v-if="employee.isActive"
                                size="small"
                                variant="text"
                                color="error"
                                :loading="busyId === employee.id"
                                @click="deactivate(employee)"
                            >
                                Deactivate
                            </v-btn>
                        </td>
                    </tr>
                    <tr v-if="!loading && employees.length === 0">
                        <td colspan="4" class="text-center text-medium-emphasis">No employees yet for this tenant.</td>
                    </tr>
                </tbody>
            </v-table>
        </v-card>

        <v-dialog v-model="dialog" max-width="480">
            <v-card title="Add employee">
                <v-form ref="form" @submit.prevent="create">
                    <v-card-text>
                        <v-text-field
                            v-model="employeeNumber"
                            label="Employee number"
                            :rules="[rules.required, rules.maxLength(32)]"
                            autofocus
                        />
                        <v-text-field
                            v-model="fullName"
                            label="Full name"
                            :rules="[rules.required, rules.maxLength(200)]"
                        />
                    </v-card-text>
                    <v-card-actions>
                        <v-spacer />
                        <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
                        <v-btn type="submit" color="primary" variant="flat" :loading="saving">Create</v-btn>
                    </v-card-actions>
                </v-form>
            </v-card>
        </v-dialog>
    </v-container>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../api'
import { notify, notifyError } from '../notify'
import { maxLength, required } from '../utils/rules'

const rules = { required, maxLength }

const employees = ref([])
const loading = ref(false)
const busyId = ref(null)
const dialog = ref(false)
const saving = ref(false)
const form = ref(null)
const employeeNumber = ref('')
const fullName = ref('')

async function load() {
    loading.value = true

    try {
        employees.value = await api.listEmployees()
    } catch (e) {
        notifyError(e)
    } finally {
        loading.value = false
    }
}

function openDialog() {
    employeeNumber.value = ''
    fullName.value = ''
    dialog.value = true
}

async function create() {
    const { valid } = await form.value.validate()

    if (!valid) {
        return
    }

    saving.value = true

    try {
        await api.createEmployee(employeeNumber.value.trim(), fullName.value.trim())
        dialog.value = false
        notify('Employee created', 'success')
        await load()
    } catch (e) {
        notifyError(e)
    } finally {
        saving.value = false
    }
}

async function deactivate(employee) {
    busyId.value = employee.id

    try {
        await api.deactivateEmployee(employee.id)
        notify(`${employee.fullName} deactivated`, 'success')
        await load()
    } catch (e) {
        notifyError(e)
    } finally {
        busyId.value = null
    }
}

onMounted(load)
</script>
