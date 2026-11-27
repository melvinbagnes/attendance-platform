<template>
    <div class="hours-bar" role="img" :aria-label="label">
        <div class="hours-bar__regular" :style="{ width: regularWidth }" />
        <div class="hours-bar__overtime" :style="{ width: overtimeWidth }" />
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatHours } from '../utils/format'

const props = defineProps({
    regular: { type: Number, default: 0 },
    overtime: { type: Number, default: 0 },
    // The bar is full at `max` hours; if the total exceeds it, the bar rescales so the parts still fit.
    max: { type: Number, default: 8 }
})

const scale = computed(() => Math.max(props.max, props.regular + props.overtime))

function toWidth(value) {
    if (scale.value <= 0) {
        return '0%'
    }

    return `${Math.round((value / scale.value) * 1000) / 10}%`
}

const regularWidth = computed(() => toWidth(props.regular))
const overtimeWidth = computed(() => toWidth(props.overtime))
const label = computed(() => `${formatHours(props.regular)} regular, ${formatHours(props.overtime)} overtime`)
</script>

<style scoped>
.hours-bar {
    display: flex;
    height: 12px;
    min-width: 120px;
    border-radius: 6px;
    overflow: hidden;
    background: rgba(var(--v-theme-on-surface), 0.08);
}

.hours-bar__regular {
    background: rgb(var(--v-theme-primary));
}

.hours-bar__overtime {
    background: rgb(var(--v-theme-warning));
}
</style>
