<template>
    <v-container>
        <v-card class="mb-6">
            <v-card-title>Clock in / out</v-card-title>
            <v-card-text>
                <v-row>
                    <v-col cols="12" md="5">
                        <v-select
                            v-model="employeeId"
                            :items="activeEmployees"
                            item-title="label"
                            item-value="id"
                            label="Employee"
                            no-data-text="Add an employee first"
                        />
                    </v-col>
                    <v-col cols="12" md="7">
                        <v-text-field v-model="note" label="Note (optional)" maxlength="500" />
                    </v-col>
                </v-row>
                <v-chip v-if="employeeId" :color="openRecord ? 'success' : 'grey'" size="small" class="mb-2">
                    {{ openRecord ? 'Clocked in' : 'Clocked out' }}
                </v-chip>
            </v-card-text>
            <v-card-actions>
                <v-btn
                    color="primary"
                    variant="flat"
                    :disabled="!employeeId || Boolean(openRecord)"
                    :loading="busy === 'in'"
                    @click="clockIn"
                >
                    Clock in
                </v-btn>
                <v-btn
                    color="secondary"
                    variant="flat"
                    :disabled="!employeeId || !openRecord"
                    :loading="busy === 'out'"
                    @click="clockOut"
                >
                    Clock out
                </v-btn>
            </v-card-actions>
        </v-card>

        <v-card>
            <v-card-title>Last 7 days (UTC)</v-card-title>
            <v-progress-linear v-if="loading" indeterminate />
            <v-table>
                <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Clock in</th>
                        <th>Clock out</th>
                        <th>Worked</th>
                        <th>Note</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="record in records" :key="record.id">
                        <td>{{ nameOf(record.employeeId) }}</td>
                        <td>{{ formatDateTime(record.clockInUtc) }}</td>
                        <td>
                            <v-chip v-if="!record.clockOutUtc" size="small" color="success">Open</v-chip>
                            <span v-else>{{ formatDateTime(record.clockOutUtc) }}</span>
                        </td>
                        <td>{{ formatHours(record.workedHours) }}</td>
                        <td>{{ record.note }}</td>
                    </tr>
                    <tr v-if="!loading && records.length === 0">
                        <td colspan="5" class="text-center text-medium-emphasis">No attendance records in this period.</td>
                    </tr>
                </tbody>
            </v-table>
        </v-card>
    </v-container>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { api } from '../api'
import { notify, notifyError } from '../notify'
import { daysAgoUtc, formatDateTime, formatHours, todayUtc } from '../utils/format'

const employees = ref([])
const records = ref([])
const employeeId = ref(null)
const note = ref('')
const loading = ref(false)
const busy = ref('')

const activeEmployees = computed(() =>
    employees.value
        .filter((employee) => employee.isActive)
        .map((employee) => ({ id: employee.id, label: `${employee.employeeNumber} - ${employee.fullName}` }))
)

const openRecord = computed(() =>
    records.value.find((record) => record.employeeId === employeeId.value && !record.clockOutUtc)
)

function nameOf(id) {
    return employees.value.find((employee) => employee.id === id)?.fullName ?? id
}

async function load() {
    loading.value = true

    try {
        const [employeeList, recordList] = await Promise.all([
            api.listEmployees(),
            api.listAttendance({ from: daysAgoUtc(7), to: todayUtc() })
        ])

        employees.value = employeeList
        records.value = recordList
    } catch (e) {
        notifyError(e)
    } finally {
        loading.value = false
    }
}

async function run(kind, action, message) {
    busy.value = kind

    try {
        await action()
        notify(message, 'success')
        note.value = ''
        await load()
    } catch (e) {
        notifyError(e)
    } finally {
        busy.value = ''
    }
}

const clockIn = () => run('in', () => api.clockIn(employeeId.value, note.value.trim()), 'Clocked in')
const clockOut = () => run('out', () => api.clockOut(employeeId.value), 'Clocked out')

onMounted(load)
</script>
