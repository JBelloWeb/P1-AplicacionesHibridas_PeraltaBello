import { Suspense, useState } from "react"
import { Link, NavLink, Outlet, useNavigate } from "react-router"
import { useLogout, useUsuario } from "../context/session.context.js"
import Cargando from "../components/Cargando.jsx"

const SECCIONES = [
    { to: "/admin", texto: "Tablero", end: true },
    { to: "/admin/barrios", texto: "Barrios" },
    { to: "/admin/clientes", texto: "Clientes" },
    { to: "/admin/usuarios", texto: "Usuarios" }
]

const claseLink = ({ isActive }) =>
    `block rounded-xl px-4 py-2 font-semibold transition-colors ${
        isActive ? "bg-durazno text-violeta-oscuro" : "text-white/85 hover:bg-white/10"
    }`

export default function AdminLayout() {
    const usuario = useUsuario()
    const logout = useLogout()
    const navigate = useNavigate()
    const [menuAbierto, setMenuAbierto] = useState(false)

    function salir() {
        logout()
        navigate("/")
    }

    const cerrarMenu = () => setMenuAbierto(false)

    return (
        <div className="min-h-screen bg-papel font-sans text-tinta md:flex">
            <aside className="bg-tinta text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col">
                <div className="flex items-center justify-between gap-3 px-5 py-4 md:block">
                    <div>
                        <Link to="/admin" onClick={cerrarMenu} className="text-xl font-bold tracking-tight">
                            Barriopoli <span className="text-durazno">Admin</span>
                        </Link>
                        <p className="text-xs text-white/60 md:mt-1">{usuario?.nombre}</p>
                    </div>
                    <button
                        onClick={() => setMenuAbierto((abierto) => !abierto)}
                        aria-expanded={menuAbierto}
                        aria-controls="menu-admin"
                        className="rounded-full border border-white/30 px-4 py-1.5 text-sm font-semibold md:hidden"
                    >
                        {menuAbierto ? "Cerrar" : "Menú"}
                    </button>
                </div>
                <div id="menu-admin" className={`${menuAbierto ? "block" : "hidden"} md:flex md:flex-1 md:flex-col`}>
                    <nav aria-label="Panel de administración" className="px-3 pb-3 md:flex-1">
                        <ul className="flex flex-col gap-1">
                            {SECCIONES.map((s) => (
                                <li key={s.to}>
                                    <NavLink to={s.to} end={s.end} onClick={cerrarMenu} className={claseLink}>
                                        {s.texto}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <div className="flex gap-4 border-t border-white/10 px-5 py-4 text-sm md:flex-col md:gap-2">
                        <Link to="/" className="font-semibold text-white/80 hover:text-durazno">
                            ← Ver sitio
                        </Link>
                        <button onClick={salir} className="text-left font-semibold text-white/80 hover:text-durazno">
                            Salir
                        </button>
                    </div>
                </div>
            </aside>
            <main className="flex-1 px-4 py-8 md:px-10">
                <Suspense fallback={<Cargando />}>
                    <Outlet />
                </Suspense>
            </main>
        </div>
    )
}
