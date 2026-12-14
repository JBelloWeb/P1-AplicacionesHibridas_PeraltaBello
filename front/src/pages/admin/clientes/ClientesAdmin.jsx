import { Link } from "react-router"
import { useApiClientes } from "../../../services/clientes.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"

export default function ClientesAdmin() {
    const api = useApiClientes()
    const { data: clientes, estado, error } = useFetch(() => api.getClientes(), [])

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-3xl font-bold text-violeta-oscuro">Clientes</h1>
                <Link to="/admin/clientes/nuevo" className="btn text-sm">
                    + Nuevo cliente
                </Link>
            </div>
            <Estado
                estado={estado}
                error={error}
                vacio={estado === "ok" && !clientes?.length && "Todavía no hay clientes registrados."}
            >
                <div className="overflow-x-auto rounded-2xl border border-lila/30 bg-white">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-lila/20 text-left text-xs uppercase tracking-wide text-violeta/60">
                                <th className="px-5 py-3">Nombre</th>
                                <th className="px-5 py-3">Barrios</th>
                                <th className="px-5 py-3 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {clientes?.map((c) => (
                                <tr key={c._id} className="border-b border-lila/10 last:border-0 hover:bg-papel/60">
                                    <td className="px-5 py-3 font-semibold text-violeta-oscuro">{c.nombre}</td>
                                    <td className="px-5 py-3 text-tinta/70">{c.cantidad_barrios}</td>
                                    <td className="px-5 py-3">
                                        <div className="flex justify-end gap-3 font-semibold">
                                            <Link
                                                to={`/admin/clientes/${c._id}`}
                                                aria-label={`Gestionar ${c.nombre}`}
                                                className="text-violeta-oscuro hover:text-violeta"
                                            >
                                                Gestionar
                                            </Link>
                                            <Link
                                                to={`/admin/clientes/${c._id}/editar`}
                                                aria-label={`Editar ${c.nombre}`}
                                                className="text-violeta-oscuro hover:text-violeta"
                                            >
                                                Editar
                                            </Link>
                                            <Link
                                                to={`/admin/clientes/${c._id}/borrar`}
                                                aria-label={`Borrar ${c.nombre}`}
                                                className="text-red-600 hover:text-red-800"
                                            >
                                                Borrar
                                            </Link>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Estado>
        </div>
    )
}
