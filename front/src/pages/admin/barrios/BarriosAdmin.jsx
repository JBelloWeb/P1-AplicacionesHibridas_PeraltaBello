import { useState } from "react"
import { Link, useSearchParams } from "react-router"
import { toast } from "react-toastify"
import { useApiBarrios } from "../../../services/barrios.service.js"
import { useApiClientes } from "../../../services/clientes.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"
import Confirmar from "../../../components/Confirmar.jsx"
import Tabla, { Fila, Celda } from "../../../components/Tabla.jsx"

const COLUMNAS = [
    { texto: "Nombre" },
    { texto: "Comuna", className: "hidden sm:table-cell" },
    { texto: "Cliente", className: "hidden md:table-cell" },
    { texto: "Acciones", className: "text-right" }
]

export default function BarriosAdmin() {
    const [searchParams, setSearchParams] = useSearchParams()
    const q = searchParams.get("q") ?? ""
    const desactivados = searchParams.get("estado") === "desactivados"

    const apiBarrios = useApiBarrios()
    const apiClientes = useApiClientes()

    const {
        data: barrios,
        estado,
        error,
        codigo,
        recargar,
        setData: setBarrios
    } = useFetch(() => apiBarrios.getBarrios({ q, eliminado: desactivados ? "true" : undefined }), [q, desactivados])
    const { data: clientes } = useFetch(() => apiClientes.getClientes(), [])
    const nombreCliente = Object.fromEntries((clientes ?? []).map((c) => [c._id, c.nombre]))

    const [aDesactivar, setADesactivar] = useState(null)

    function setParam(clave, valor) {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev)
                if (valor) next.set(clave, valor)
                else next.delete(clave)
                return next
            },
            { replace: true }
        )
    }

    const quitarDeLaLista = (id) => setBarrios((prev) => (prev ?? []).filter((b) => b._id !== id))

    async function desactivar() {
        try {
            await apiBarrios.borrarBarrio(aDesactivar._id)
            quitarDeLaLista(aDesactivar._id)
            toast.success(`"${aDesactivar.nombre}" fue desactivado.`)
            setADesactivar(null)
        } catch (err) {
            toast.error(err.message ?? "No se pudo desactivar el barrio")
        }
    }

    async function reactivar(barrio) {
        try {
            await apiBarrios.activarBarrio(barrio._id)
            quitarDeLaLista(barrio._id)
            toast.success(`"${barrio.nombre}" reactivado.`)
        } catch (err) {
            toast.error(err.message ?? "No se pudo reactivar el barrio")
        }
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-3xl font-bold text-violeta-oscuro">Barrios</h1>
                <Link to="/admin/barrios/nuevo" className="btn text-sm">
                    + Nuevo barrio
                </Link>
            </div>

            <div className="flex flex-wrap gap-3 rounded-2xl border border-lila/30 bg-white p-4">
                <input
                    type="search"
                    value={q}
                    onChange={(e) => setParam("q", e.target.value)}
                    placeholder="Buscar por nombre…"
                    aria-label="Buscar barrio por nombre"
                    className="campo min-w-48 flex-1"
                />
                <select
                    value={desactivados ? "desactivados" : ""}
                    onChange={(e) => setParam("estado", e.target.value)}
                    aria-label="Estado de los barrios"
                    className="campo w-auto"
                >
                    <option value="">Activos</option>
                    <option value="desactivados">Desactivados</option>
                </select>
            </div>

            <Estado
                estado={estado}
                error={error}
                codigo={codigo}
                recargar={recargar}
                vacio={
                    estado === "ok" &&
                    !barrios?.length &&
                    (desactivados ? "No hay barrios desactivados." : "No hay barrios con ese filtro.")
                }
            >
                <Tabla columnas={COLUMNAS}>
                    {barrios?.map((b) => (
                        <Fila key={b._id}>
                            <Celda className="font-semibold text-violeta-oscuro">{b.nombre}</Celda>
                            <Celda className="hidden text-tinta/70 sm:table-cell">{b.comuna}</Celda>
                            <Celda className="hidden text-tinta/70 md:table-cell">
                                {b.clienteId ? (nombreCliente[b.clienteId] ?? "…") : "—"}
                            </Celda>
                            <Celda>
                                <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 font-semibold">
                                    {!desactivados && (
                                        <Link to={`/barrios/${b._id}`} className="text-tinta/60 hover:text-violeta">
                                            Ver
                                        </Link>
                                    )}
                                    <Link
                                        to={`/admin/barrios/${b._id}/editar`}
                                        aria-label={`Editar ${b.nombre}`}
                                        className="text-violeta-oscuro hover:text-violeta"
                                    >
                                        Editar
                                    </Link>
                                    {desactivados ? (
                                        <button
                                            onClick={() => reactivar(b)}
                                            aria-label={`Reactivar ${b.nombre}`}
                                            className="text-violeta-oscuro hover:text-violeta"
                                        >
                                            Reactivar
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setADesactivar(b)}
                                            aria-label={`Desactivar ${b.nombre}`}
                                            className="text-red-600 hover:text-red-800"
                                        >
                                            Desactivar
                                        </button>
                                    )}
                                </div>
                            </Celda>
                        </Fila>
                    ))}
                </Tabla>
            </Estado>

            <Confirmar
                abierto={Boolean(aDesactivar)}
                titulo="¿Desactivar barrio?"
                textoConfirmar="Sí, desactivar"
                onConfirmar={desactivar}
                onCancelar={() => setADesactivar(null)}
            >
                <p>
                    <strong>{aDesactivar?.nombre}</strong> deja de verse en el sitio. Es una baja lógica: lo podés
                    reactivar desde el filtro "Desactivados".
                </p>
            </Confirmar>
        </div>
    )
}
