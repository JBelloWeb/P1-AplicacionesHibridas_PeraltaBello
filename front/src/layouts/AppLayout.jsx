import { Suspense } from "react"
import { Outlet } from "react-router"
import { ToastContainer } from "react-toastify"
import Cargando from "../components/Cargando.jsx"
import AvisoServidor from "../components/AvisoServidor.jsx"

export default function AppLayout() {
    return (
        <>
            <Suspense fallback={<Cargando />}>
                <Outlet />
            </Suspense>
            <ToastContainer position="bottom-right" theme="light" toastClassName="!rounded-2xl !font-sans" />
            <AvisoServidor />
        </>
    )
}
