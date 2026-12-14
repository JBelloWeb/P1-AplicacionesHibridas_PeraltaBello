import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "react-toastify"
import { useApiClientes } from "../../../services/clientes.service.js"
import { useApiBarrios } from "../../../services/barrios.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"
import Confirmar from "../../../components/Confirmar.jsx"

export default function DetalleClienteAdmin() {
    const { id } = useParams()
    const apiClientes = useApiClientes()
    const apiBarrios = useApiBarrios()

    const { data: cliente, estado, error, codigo, recargar } = useFetch(() => apiClientes.getCliente(id), [id])

    const {
        data: barriosAsociados,
        estado: estadoBarrios,
        setData: setBarriosAsociados
    } = useFetch(() => apiClientes.getBarriosDeCliente(id), [id])

    const { data: todosBarrios, setData: setTodosBarrios } = useFetch(() => apiBarrios.getBarrios(), [])

    const [seleccionado, setSeleccionado] = useState("")
    const [confirmando, setConfirmando] = useState(false)
    const navigate = useNavigate()

    async function borrar() {
        try {
            await apiClientes.borrarCliente(id)
            toast.success("Cliente eliminado.")
            navigate("/admin/clientes")
        } catch (err) {
            toast.error(err.message ?? "No se pudo eliminar el cliente")
        }
    }

    const disponibles = (todosBarrios ?? []).filter((b) => !b.clienteId)

    async function asociar() {
        if (!seleccionado) return
        try {
            const barrio = await apiClientes.asociarBarrio(id, seleccionado)
            setBarriosAsociados((prev) => [...(prev ?? []), barrio])
            setTodosBarrios((prev) =>
                (prev ?? []).map((b) => (b._id === seleccionado ? { ...b, clienteId: id } : b))
            )
            setSeleccionado("")
            toast.success("Barrio asociado.")
        } catch (err) {
            toast.error(err.message ?? "No se pudo asociar el barrio")
        }
    }

    async function desasociar(barrioId) {
        try {
            await apiClientes.desasociarBarrio(id, barrioId)
            setBarriosAsociados((prev) => prev?.filter((b) => b._id !== barrioId))
            setTodosBarrios((prev) =>
                (prev ?? []).map((b) => (b._id === barrioId ? { ...b, clienteId: undefined } : b))
            )
            toast.success("Barrio quitado.")
        } catch (err) {
            toast.error(err.message ?? "No se pudo quitar el barrio")
        }
    }

    return (
        <Estado estado={estado} error={error} codigo={codigo} recargar={recargar} volver={{ to: "/admin/clientes", texto: "Volver a clientes" }}>
            {cliente && (
                <div className="flex max-w-3xl flex-col gap-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-violeta-oscuro">{cliente.nombre}</h1>
                            {cliente.descripcion && <p className="mt-1 text-tinta/70">{cliente.descripcion}</p>}
                        </div>
                        <div className="flex gap-2">
                            <Link to={`/admin/clientes/${id}/editar`} className="btn-sec text-sm">
                                Editar
                            </Link>
                            <button onClick={() => setConfirmando(true)} className="btn-peligro text-sm">
                                Borrar
                            </button>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-lila/30 bg-white p-5">
                        <h2 className="mb-4 font-semibold text-violeta-oscuro">Barrios asociados</h2>

                        {estadoBarrios === "cargando" ? (
                            <p className="text-sm text-violeta animate-pulse">Cargando…</p>
                        ) : barriosAsociados?.length === 0 ? (
                            <p className="text-sm text-tinta/60">Este cliente todavía no tiene barrios asociados.</p>
                        ) : (
                            <ul className="flex flex-col gap-2">
                                {barriosAsociados?.map((barrio) => (
                                    <li
                                        key={barrio._id}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-lila/20 px-4 py-2"
                                    >
                                        <span className="font-semibold text-violeta-oscuro">
                                            {barrio.nombre}
                                            <span className="ml-2 text-xs font-normal text-tinta/50">C{barrio.comuna}</span>
                                        </span>
                                        <button
                                            onClick={() => desasociar(barrio._id)}
                                            className="text-xs font-semibold text-red-600 hover:text-red-800"
                                        >
                                            Quitar
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {disponibles.length > 0 && (
                            <div className="mt-5 flex gap-2 border-t border-lila/20 pt-4">
                                <select
                                    value={seleccionado}
                                    onChange={(e) => setSeleccionado(e.target.value)}
                                    aria-label="Barrio para asociar al cliente"
                                    className="campo flex-1"
                                >
                                    <option value="">Seleccioná un barrio para asociar…</option>
                                    {disponibles.map((b) => (
                                        <option key={b._id} value={b._id}>
                                            {b.nombre} (C{b.comuna})
                                        </option>
                                    ))}
                                </select>
                                <button onClick={asociar} disabled={!seleccionado} className="btn text-sm disabled:opacity-40">
                                    Asociar
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-3">
                        <Link to="/admin/clientes" className="btn-sec">
                            ← Volver a clientes
                        </Link>
                        <Link to={`/clientes/${id}`} className="btn-sec">
                            Ver en el sitio
                        </Link>
                    </div>

                    <Confirmar
                        abierto={confirmando}
                        titulo="¿Eliminar cliente?"
                        textoConfirmar="Sí, eliminar"
                        onConfirmar={borrar}
                        onCancelar={() => setConfirmando(false)}
                    >
                        <p>
                            <strong>{cliente.nombre}</strong> se elimina de forma permanente.
                            {barriosAsociados?.length > 0 &&
                                ` Sus ${barriosAsociados.length} barrio(s) asociados quedan libres.`}
                        </p>
                    </Confirmar>
                </div>
            )}
        </Estado>
    )
}
