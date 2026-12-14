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

    return (
        <SessionContext.Provider value={{ usuario, login, logout }}>
            {children}
        </SessionContext.Provider>
    )
}
