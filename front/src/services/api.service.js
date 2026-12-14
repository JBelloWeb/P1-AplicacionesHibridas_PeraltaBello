import { medirPedido } from "./servidor.js"

const BASE = import.meta.env.VITE_API_URL

export async function call(uri, method = "GET", body) {
    const token = sessionStorage.getItem("token")
    const headers = { "Content-Type": "application/json" }
    if (token) headers["Authorization"] = `Bearer ${token}`

    const opciones = { method, headers }
    if (body !== undefined && method !== "GET") opciones.body = JSON.stringify(body)

    let res
    try {
        res = await medirPedido(fetch(`${BASE}${uri}`, opciones))
    } catch {
        const err = new Error("No se pudo conectar con el servidor. Revisá tu conexión y probá de nuevo.")
        err.status = 0
        err.mensajes = []
        throw err
    }

    if (res.status === 401 && token && !uri.startsWith("/auth/")) {
        sessionStorage.removeItem("token")
        sessionStorage.removeItem("usuario")
        window.location.href = "/login"
        throw new Error("Sesión vencida")
    }

    const datos = await res.json().catch(() => null)

    if (!res.ok) {
        const err = new Error(datos?.message ?? "Error del servidor")
        err.status = res.status
        err.mensajes = datos?.errores ?? []
        throw err
    }

    return datos
}
