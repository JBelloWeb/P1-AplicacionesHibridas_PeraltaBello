import "@testing-library/jest-dom/vitest"
import { afterEach } from "vitest"
import { cleanup } from "@testing-library/react"

// Sin globals: true, Testing Library no limpia sola entre tests.
afterEach(() => {
    cleanup()
    sessionStorage.clear()
})
