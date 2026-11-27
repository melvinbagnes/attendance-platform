import { reactive } from 'vue'

// One shared snackbar state, rendered by App.vue.
export const notification = reactive({ show: false, text: '', color: 'info' })

export function notify(text, color = 'info') {
    notification.text = text
    notification.color = color
    notification.show = true
}

export function notifyError(error) {
    notify(error?.message ?? 'Something went wrong', 'error')
}
