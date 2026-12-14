import { Suspense } from "react"
import { Outlet } from "react-router"
import Nav from "../components/Nav.jsx"
import Cargando from "../components/Cargando.jsx"

export default function PublicLayout() {
    return (
        <div className="min-h-screen bg-papel text-tinta font-sans">
            <Nav />
            <main className="mx-auto max-w-6xl px-4 py-8">
                <Suspense fallback={<Cargando />}>
                    <Outlet />
                </Suspense>
            </main>
        </div>
    )
}
