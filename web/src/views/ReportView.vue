<template>
    <v-container>
        <v-card>
            <v-card-title class="d-flex align-center">
                <span>Daily report</span>
                <v-spacer />
                <v-text-field
                    v-model="date"
                    type="date"
                    label="Date (UTC)"
                    density="compact"
                    hide-details
                    style="max-width: 200px"
                />
            </v-card-title>
            <v-card-subtitle v-if="report">
                Regular hours per day: {{ report.regularHoursPerDay }}. Anything above that counts as overtime.
            </v-card-subtitle>

            <v-progress-linear v-if="loading" indeterminate />

            <v-table>
                <thead>
                    <tr>
                        <th>Employee</th>
                        <th class="text-right">Regular</th>
                        <th class="text-right">Overtime</th>
                        <th class="text-right">Total</th>
                        <th>Hours</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row in rows" :key="row.employeeId">
                        <td>{{ row.employeeNumber }} - {{ row.fullName }}</td>
                        <td class="text-right">{{ formatHours(row.regularHours) }}</td>
                        <td class="text-right">{{ formatHours(row.overtimeHours) }}</td>
                        <td class="text-right">{{ formatHours(row.totalHours) }}</td>
                        <td>
                            <HoursBar :regular="row.regularHours" :overtime="row.overtimeHours" :max="barMax" />
                        </td>
                        <td>
                            <v-chip v-if="row.hasOpenRecord" size="small" color="success">Clocked in</v-chip>
                        </td>
                    </tr>
                    <tr v-if="!loading && rows.length === 0">
                        <td colspan="6" class="text-center text-medium-emphasis">No attendance for this date.</td>
                    </tr>
                </tbody>
                <tfoot v-if="rows.length > 0">
                    <tr class="font-weight-bold">
                        <td>Total</td>
                        <td class="text-right">{{ formatHours(totals.regular) }}</td>
                        <td class="text-right">{{ formatHours(totals.overtime) }}</td>
                        <td class="text-right">{{ formatHours(totals.total) }}</td>
                        <td colspan="2" />
                    </tr>
                </tfoot>
            </v-table>
        </v-card>
    </v-container>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api } from '../api'
import HoursBar from '../components/HoursBar.vue'
import { notifyError } from '../notify'
import { formatHours, todayUtc } from '../utils/format'

const date = ref(todayUtc())
const report = ref(null)
const loading = ref(false)

const rows = computed(() => report.value?.employees ?? [])

const barMax = computed(() =>
    Math.max(report.value?.regularHoursPerDay ?? 8, ...rows.value.map((row) => row.totalHours))
)

const totals = computed(() => ({
    regular: rows.value.reduce((sum, row) => sum + row.regularHours, 0),
    overtime: rows.value.reduce((sum, row) => sum + row.overtimeHours, 0),
    total: rows.value.reduce((sum, row) => sum + row.totalHours, 0)
}))

async function load() {
    if (!date.value) {
        return
    }

    loading.value = true

    try {
        report.value = await api.dailyReport(date.value)
    } catch (e) {
        notifyError(e)
    } finally {
        loading.value = false
    }
}

watch(date, load)
onMounted(load)
</script>
