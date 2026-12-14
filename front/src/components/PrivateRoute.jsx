import { Navigate, useLocation } from "react-router"
import { useUsuario } from "../context/session.context.js"

export default function PrivateRoute({ element, roles }) {
    const usuario = useUsuario()
    const location = useLocation()

    if (!usuario) return <Navigate to="/login" replace state={{ desde: location }} />
    if (roles && !roles.includes(usuario.rol)) return <Navigate to="/" replace />

    return element
}
