import { useState } from "react"
import { Link, useSearchParams } from "react-router"
import { toast } from "react-toastify"
import { useApiClientes } from "../../../services/clientes.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"
import Confirmar from "../../../components/Confirmar.jsx"
import Tabla, { Fila, Celda } from "../../../components/Tabla.jsx"

const COLUMNAS = [
    { texto: "Nombre" },
    { texto: "Barrios", className: "hidden sm:table-cell" },
    { texto: "Acciones", className: "text-right" }
]

const normalizar = (texto) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

export default function ClientesAdmin() {
    const [searchParams, setSearchParams] = useSearchParams()
    const q = searchParams.get("q") ?? ""

    const api = useApiClientes()
    const { data: clientes, estado, error, codigo, recargar, setData: setClientes } = useFetch(() => api.getClientes(), [])
    const [aBorrar, setABorrar] = useState(null)

    const visibles = (clientes ?? []).filter((c) => normalizar(c.nombre).includes(normalizar(q)))

    async function borrar() {
        try {
            await api.borrarCliente(aBorrar._id)
            setClientes((prev) => (prev ?? []).filter((c) => c._id !== aBorrar._id))
            toast.success(`"${aBorrar.nombre}" fue eliminado.`)
            setABorrar(null)
        } catch (err) {
            toast.error(err.message ?? "No se pudo eliminar el cliente")
        }
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-3xl font-bold text-violeta-oscuro">Clientes</h1>
                <Link to="/admin/clientes/nuevo" className="btn text-sm">
                    + Nuevo cliente
                </Link>
            </div>

            <div className="rounded-2xl border border-lila/30 bg-white p-4">
                <input
                    type="search"
                    value={q}
                    onChange={(e) =>
                        setSearchParams(e.target.value ? { q: e.target.value } : {}, { replace: true })
                    }
                    placeholder="Buscar por nombre…"
                    aria-label="Buscar cliente por nombre"
                    className="campo"
                />
            </div>

            <Estado
                estado={estado}
                error={error}
                codigo={codigo}
                recargar={recargar}
                vacio={
                    estado === "ok" &&
                    !visibles.length &&
                    (clientes?.length ? "No hay clientes con ese nombre." : "Todavía no hay clientes registrados.")
                }
            >
                <Tabla columnas={COLUMNAS}>
                    {visibles.map((c) => (
                        <Fila key={c._id}>
                            <Celda className="font-semibold text-violeta-oscuro">{c.nombre}</Celda>
                            <Celda className="hidden text-tinta/70 sm:table-cell">{c.cantidad_barrios}</Celda>
                            <Celda>
                                <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 font-semibold">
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
                                    <button
                                        onClick={() => setABorrar(c)}
                                        aria-label={`Borrar ${c.nombre}`}
                                        className="text-red-600 hover:text-red-800"
                                    >
                                        Borrar
                                    </button>
                                </div>
                            </Celda>
                        </Fila>
                    ))}
                </Tabla>
            </Estado>

            <Confirmar
                abierto={Boolean(aBorrar)}
                titulo="¿Eliminar cliente?"
                textoConfirmar="Sí, eliminar"
                onConfirmar={borrar}
                onCancelar={() => setABorrar(null)}
            >
                <p>
                    <strong>{aBorrar?.nombre}</strong> se elimina de forma permanente.
                    {aBorrar?.cantidad_barrios > 0 &&
                        ` Sus ${aBorrar.cantidad_barrios} barrio(s) asociados quedan libres.`}
                </p>
            </Confirmar>
        </div>
    )
}
