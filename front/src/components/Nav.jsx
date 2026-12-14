import { useState } from "react"
import { Link, NavLink, useNavigate } from "react-router"
import { useUsuario, useLogout } from "../context/session.context.js"

const claseLink = ({ isActive }) =>
    `block py-2 md:py-0 ${isActive ? "text-durazno" : "text-white/85 hover:text-durazno"} transition-colors`

const clasePildora =
    "block rounded-full bg-durazno px-4 py-1.5 text-center font-semibold text-violeta-oscuro hover:bg-durazno/80 transition-colors md:py-1"

export default function Nav() {
    const usuario = useUsuario()
    const logout = useLogout()
    const navigate = useNavigate()
    const [abierto, setAbierto] = useState(false)

    const cerrar = () => setAbierto(false)

    function salir() {
        cerrar()
        logout()
        navigate("/")
    }

    return (
        <header className="bg-violeta-oscuro text-white shadow-sm">
            <nav aria-label="Principal" className="mx-auto max-w-6xl px-4 py-3 md:flex md:items-center md:gap-6">
                <div className="flex items-center justify-between gap-4 md:mr-auto">
                    <Link to="/" onClick={cerrar} className="text-xl font-bold tracking-tight hover:text-durazno transition-colors">
                        Barriopoli
                    </Link>
                    <button
                        onClick={() => setAbierto((a) => !a)}
                        aria-expanded={abierto}
                        aria-controls="menu-principal"
                        className="rounded-full border border-white/40 px-4 py-1.5 text-sm font-semibold md:hidden"
                    >
                        {abierto ? "Cerrar" : "Menú"}
                    </button>
                </div>

                <div
                    id="menu-principal"
                    className={`${abierto ? "flex" : "hidden"} mt-3 flex-col gap-1 border-t border-white/15 pt-3 text-sm font-semibold md:mt-0 md:flex md:flex-row md:items-center md:gap-5 md:border-0 md:pt-0`}
                >
                    <NavLink to="/barrios" onClick={cerrar} className={claseLink}>
                        Barrios
                    </NavLink>
                    {usuario && (
                        <NavLink to="/clientes" onClick={cerrar} className={claseLink}>
                            Clientes
                        </NavLink>
                    )}
                    {usuario?.rol === "admin" && (
                        <Link to="/admin" onClick={cerrar} className={`${clasePildora} my-1 md:my-0`}>
                            Panel
                        </Link>
                    )}
                    {usuario ? (
                        <div className="mt-2 flex items-center gap-3 border-t border-white/15 pt-3 md:mt-0 md:border-0 md:pt-0">
                            <NavLink
                                to="/perfil"
                                onClick={cerrar}
                                title="Mi perfil"
                                className={({ isActive }) =>
                                    `flex-1 truncate md:max-w-40 ${isActive ? "text-durazno" : "text-white/85 hover:text-durazno"}`
                                }
                            >
                                {usuario.nombre}
                            </NavLink>
                            <button
                                onClick={salir}
                                className="rounded-full border-2 border-white/60 px-4 py-1 text-white/90 hover:bg-white/10 transition-colors"
                            >
                                Salir
                            </button>
                        </div>
                    ) : (
                        <>
                            <NavLink to="/login" onClick={cerrar} className={claseLink}>
                                Ingresar
                            </NavLink>
                            <NavLink to="/registro" onClick={cerrar} className={`${clasePildora} my-1 md:my-0`}>
                                Registrarse
                            </NavLink>
                        </>
                    )}
                </div>
            </nav>
        </header>
    )
}
