import { call } from "./api.service.js"

export function useApiUsuarios() {
    return {
        registro: (body) => call("/auth/registro", "POST", body),
        login: (body) => call("/auth/login", "POST", body),
        getUsuarios: () => call("/usuarios"),
        getUsuario: (id) => call(`/usuarios/${id}`),
        cambiarRol: (id, rol) => call(`/usuarios/${id}`, "PATCH", { rol }),
        borrarUsuario: (id) => call(`/usuarios/${id}`, "DELETE"),
        getPerfil: () => call("/usuarios/yo"),
        actualizarPerfil: (body) => call("/usuarios/yo", "PATCH", body),
        cambiarPassword: (body) => call("/usuarios/yo/password", "PATCH", body)
    }
}
