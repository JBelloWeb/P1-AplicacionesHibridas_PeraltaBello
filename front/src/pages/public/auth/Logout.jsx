import { useEffect, useEffectEvent } from "react"
import { useNavigate } from "react-router"
import { useLogout } from "../../../context/session.context.js"

export default function Logout() {
    const logout = useLogout()
    const navigate = useNavigate()

    const salir = useEffectEvent(() => {
        logout()
        navigate("/", { replace: true })
    })

    useEffect(() => {
        salir()
    }, [])

    return null
}
