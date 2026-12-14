import { Link } from "react-router"
import { useApiBarrios } from "../../../services/barrios.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"

export default function BarriosAdmin() {
    const api = useApiBarrios()
    const { data: barrios, estado, error } = useFetch(() => api.getBarrios(), [])

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-3xl font-bold text-violeta-oscuro">Barrios</h1>
                <div className="flex gap-2">
                    <Link to="/admin/barrios/desactivados" className="btn-sec text-sm">
                        Desactivados
                    </Link>
                    <Link to="/admin/barrios/nuevo" className="btn text-sm">
                        + Nuevo barrio
                    </Link>
                </div>
            </div>
            <Estado
                estado={estado}
                error={error}
                vacio={estado === "ok" && !barrios?.length && "Todavía no hay barrios cargados."}
            >
                <div className="overflow-x-auto rounded-2xl border border-lila/30 bg-white">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-lila/20 text-left text-xs uppercase tracking-wide text-violeta/60">
                                <th className="px-5 py-3">Nombre</th>
                                <th className="px-5 py-3">Comuna</th>
                                <th className="px-5 py-3 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {barrios?.map((b) => (
                                <tr key={b._id} className="border-b border-lila/10 last:border-0 hover:bg-papel/60">
                                    <td className="px-5 py-3 font-semibold text-violeta-oscuro">{b.nombre}</td>
                                    <td className="px-5 py-3 text-tinta/70">{b.comuna}</td>
                                    <td className="px-5 py-3">
                                        <div className="flex justify-end gap-3 font-semibold">
                                            <Link to={`/barrios/${b._id}`} className="text-tinta/60 hover:text-violeta">
                                                Ver
                                            </Link>
                                            <Link
                                                to={`/admin/barrios/${b._id}/editar`}
                                                aria-label={`Editar ${b.nombre}`}
                                                className="text-violeta-oscuro hover:text-violeta"
                                            >
                                                Editar
                                            </Link>
                                            <Link
                                                to={`/admin/barrios/${b._id}/borrar`}
                                                aria-label={`Desactivar ${b.nombre}`}
                                                className="text-red-600 hover:text-red-800"
                                            >
                                                Desactivar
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
