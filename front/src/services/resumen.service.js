import { call } from "./api.service.js"

export function useApiResumen() {
    return {
        getResumen: () => call("/resumen")
    }
}
