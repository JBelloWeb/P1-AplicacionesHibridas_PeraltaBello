import { useState } from "react"
import { jwtDecode } from "jwt-decode"
import { SessionContext } from "./session.context.js"

function obtenerSesionInicial() {
    const token = sessionStorage.getItem("token")
    if (!token) return null
    try {
        const { exp } = jwtDecode(token)
        if (Date.now() / 1000 > exp) {
            sessionStorage.clear()
            return null
        }
        return JSON.parse(sessionStorage.getItem("usuario"))
    } catch {
        return null
    }
}

export default function SessionProvider({ children }) {
    const [usuario, setUsuario] = useState(obtenerSesionInicial)

    function login(datos) {
        const { token, ...perfil } = datos
        sessionStorage.setItem("token", token)
        sessionStorage.setItem("usuario", JSON.stringify(perfil))
        setUsuario(perfil)
    }

    function logout() {
        sessionStorage.removeItem("token")
        sessionStorage.removeItem("usuario")
        setUsuario(null)
    }

    // Cambios del propio perfil (por ahora, el nombre): se guardan sin volver a pedir token,
    // porque el back lee nombre y rol de la base en cada pedido (validateToken).
    function actualizarUsuario(cambios) {
        const nuevo = { ...usuario, ...cambios }
        sessionStorage.setItem("usuario", JSON.stringify(nuevo))
        setUsuario(nuevo)
    }

    return (
        <SessionContext.Provider value={{ usuario, login, logout, actualizarUsuario }}>
            {children}
        </SessionContext.Provider>
    )
}
