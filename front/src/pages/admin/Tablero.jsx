import { Link } from "react-router"
import { useUsuario } from "../../context/session.context.js"
import { useApiResumen } from "../../services/resumen.service.js"
import { useFetch } from "../../hooks/useFetch.js"
import Estado from "../../components/Estado.jsx"

function Tarjeta({ to, titulo, valor, detalle, accion }) {
    return (
        <Link to={to} className="card gap-1 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-violeta/70">{titulo}</h2>
            <p className="text-5xl font-bold text-violeta-oscuro">{valor}</p>
            <p className="text-sm text-tinta/70">{detalle}</p>
            <p className="mt-3 text-sm font-semibold text-violeta-oscuro">{accion} →</p>
        </Link>
    )
}

export default function Tablero() {
    const usuario = useUsuario()
    const api = useApiResumen()
    const { data: resumen, estado, error, codigo, recargar } = useFetch(() => api.getResumen(), [])

    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-3xl font-bold text-violeta-oscuro">Tablero</h1>
                <p className="text-tinta/60">Hola, {usuario?.nombre}. Así está Barriopoli hoy.</p>
            </div>
            <Estado estado={estado} error={error} codigo={codigo} recargar={recargar}>
                {resumen && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                        <Tarjeta
                            to="/admin/barrios"
                            titulo="Barrios activos"
                            valor={resumen.barrios.activos}
                            detalle={`${resumen.barrios.desactivados} desactivados`}
                            accion="Administrar barrios"
                        />
                        <Tarjeta
                            to="/admin/clientes"
                            titulo="Clientes"
                            valor={resumen.clientes.total}
                            detalle={`${resumen.clientes.conBarrios} con barrios asociados`}
                            accion="Administrar clientes"
                        />
                        <Tarjeta
                            to="/admin/usuarios"
                            titulo="Usuarios"
                            valor={resumen.usuarios.total}
                            detalle={`${resumen.usuarios.admin} admin · ${resumen.usuarios.user} user`}
                            accion="Administrar usuarios"
                        />
                    </div>
                )}
            </Estado>
        </div>
    )
}
