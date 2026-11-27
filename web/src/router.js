import { createRouter, createWebHistory } from 'vue-router'
import { authGuard } from './guards'
import { useAuthStore } from './stores/auth'

const routes = [
    { path: '/', redirect: { name: 'attendance' } },
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue'), meta: { public: true } },
    { path: '/attendance', name: 'attendance', component: () => import('./views/AttendanceView.vue') },
    { path: '/employees', name: 'employees', component: () => import('./views/EmployeesView.vue') },
    { path: '/report', name: 'report', component: () => import('./views/ReportView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

router.beforeEach((to) => authGuard(to, useAuthStore()))

export default router
