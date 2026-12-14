import { Link, useParams } from "react-router"
import { useApiClientes } from "../../../services/clientes.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import { useEsAdmin } from "../../../context/session.context.js"
import Estado from "../../../components/Estado.jsx"
import EnlacePanel from "../../../components/EnlacePanel.jsx"

export default function DetalleCliente() {
    const { id } = useParams()
    const esAdmin = useEsAdmin()
    const api = useApiClientes()

    const { data: cliente, estado, error, codigo, recargar } = useFetch(() => api.getCliente(id), [id])
    const { data: barrios, estado: estadoBarrios } = useFetch(() => api.getBarriosDeCliente(id), [id])

    return (
        <Estado estado={estado} error={error} codigo={codigo} recargar={recargar} volver={{ to: "/clientes", texto: "Ver todos los clientes" }}>
            {cliente && (
                <div className="mx-auto flex max-w-3xl flex-col gap-6">
                    <div className="overflow-hidden rounded-3xl border border-lila/30 bg-white">
                        {cliente.foto && (
                            <div className="h-48">
                                <img src={cliente.foto} alt={cliente.nombre} className="h-full w-full object-cover" />
                            </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
                            <div>
                                <h1 className="text-3xl font-bold text-violeta-oscuro">{cliente.nombre}</h1>
                                {cliente.descripcion && <p className="mt-1 text-tinta/70">{cliente.descripcion}</p>}
                            </div>
                            {esAdmin && <EnlacePanel to={`/admin/clientes/${id}`} />}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-lila/30 bg-white p-5">
                        <h2 className="mb-4 font-semibold text-violeta-oscuro">Barrios asociados</h2>
                        {estadoBarrios === "cargando" ? (
                            <p className="text-sm text-violeta animate-pulse">Cargando…</p>
                        ) : barrios?.length === 0 ? (
                            <p className="text-sm text-tinta/60">Este cliente todavía no tiene barrios asociados.</p>
                        ) : (
                            <ul className="flex flex-col gap-2">
                                {barrios?.map((barrio) => (
                                    <li key={barrio._id} className="rounded-xl border border-lila/20 px-4 py-2">
                                        <Link
                                            to={`/barrios/${barrio._id}`}
                                            className="font-semibold text-violeta-oscuro hover:text-violeta"
                                        >
                                            {barrio.nombre}
                                            <span className="ml-2 text-xs font-normal text-tinta/50">C{barrio.comuna}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <Link to="/clientes" className="btn-sec self-start">
                        ← Volver a clientes
                    </Link>
                </div>
            )}
        </Estado>
    )
}
