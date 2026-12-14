import { Navigate, useLocation } from "react-router"

export default function AlPanel() {
    const { pathname, search } = useLocation()
    return <Navigate to={`/admin${pathname}${search}`} replace />
}
