import { Link } from "react-router"
import { useUsuario } from "../../context/session.context.js"

const ACCESOS = [
    { to: "/admin/barrios", titulo: "Barrios", texto: "Alta, edición, baja lógica y reactivación." },
    { to: "/admin/clientes", titulo: "Clientes", texto: "Alta, edición, baja y barrios asociados." },
    { to: "/admin/usuarios", titulo: "Usuarios", texto: "Cuentas registradas y sus roles." }
]

export default function Tablero() {
    const usuario = useUsuario()

    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-3xl font-bold text-violeta-oscuro">Tablero</h1>
                <p className="text-tinta/60">Hola, {usuario?.nombre}. Elegí qué querés administrar.</p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {ACCESOS.map((a) => (
                    <Link key={a.to} to={a.to} className="card p-6">
                        <h2 className="text-xl font-bold text-violeta-oscuro">{a.titulo}</h2>
                        <p className="mt-1 text-sm text-tinta/70">{a.texto}</p>
                    </Link>
                ))}
            </div>
        </div>
    )
}
