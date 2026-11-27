import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import HoursBar from './HoursBar.vue'

function widths(props) {
    const wrapper = mount(HoursBar, { props })
    const regular = wrapper.get('.hours-bar__regular').element.style.width
    const overtime = wrapper.get('.hours-bar__overtime').element.style.width

    return { wrapper, regular, overtime }
}

describe('HoursBar', () => {
    it('fills the bar proportionally to the max', () => {
        const { regular, overtime } = widths({ regular: 4, overtime: 0, max: 8 })

        expect(regular).toBe('50%')
        expect(overtime).toBe('0%')
    })

    it('rescales when the total exceeds the max so the parts still fit', () => {
        const { regular, overtime } = widths({ regular: 8, overtime: 2, max: 8 })

        expect(regular).toBe('80%')
        expect(overtime).toBe('20%')
    })

    it('handles zero hours', () => {
        const { regular, overtime } = widths({ regular: 0, overtime: 0, max: 0 })

        expect(regular).toBe('0%')
        expect(overtime).toBe('0%')
    })

    it('has an accessible label', () => {
        const { wrapper } = widths({ regular: 8, overtime: 1.5 })

        expect(wrapper.attributes('aria-label')).toBe('8.00 h regular, 1.50 h overtime')
    })
})
