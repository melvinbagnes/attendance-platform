// jsdom has no ResizeObserver; Vuetify's layout components expect one.
class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
}

globalThis.ResizeObserver ??= ResizeObserverStub
