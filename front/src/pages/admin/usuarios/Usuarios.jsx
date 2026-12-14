import { useState } from "react"
import { useSearchParams } from "react-router"
import { toast } from "react-toastify"
import { useUsuario } from "../../../context/session.context.js"
import { useApiUsuarios } from "../../../services/usuarios.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"
import Confirmar from "../../../components/Confirmar.jsx"
import Tabla, { Fila, Celda } from "../../../components/Tabla.jsx"

const COLUMNAS = [
    { texto: "Nombre" },
    { texto: "Email", className: "hidden md:table-cell" },
    { texto: "Rol" },
    { texto: "Alta", className: "hidden lg:table-cell" },
    { texto: "Acciones", className: "text-right" }
]

export default function Usuarios() {
    const yo = useUsuario()
    const [searchParams, setSearchParams] = useSearchParams()
    const q = (searchParams.get("q") ?? "").toLowerCase()
    const rol = searchParams.get("rol") ?? ""

    const api = useApiUsuarios()
    const { data: usuarios, estado, error, codigo, recargar, setData: setUsuarios } = useFetch(() => api.getUsuarios(), [])
    const [aBorrar, setABorrar] = useState(null)

    const visibles = (usuarios ?? []).filter(
        (u) =>
            (!rol || u.rol === rol) &&
            (u.nombre.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    )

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

    async function cambiarRol(usuario, nuevoRol) {
        try {
            await api.cambiarRol(usuario._id, nuevoRol)
            setUsuarios((prev) => (prev ?? []).map((u) => (u._id === usuario._id ? { ...u, rol: nuevoRol } : u)))
            toast.success(`${usuario.nombre} ahora es ${nuevoRol}.`)
        } catch (err) {
            toast.error(err.message ?? "No se pudo cambiar el rol")
        }
    }

    async function borrar() {
        try {
            await api.borrarUsuario(aBorrar._id)
            setUsuarios((prev) => (prev ?? []).filter((u) => u._id !== aBorrar._id))
            toast.success(`La cuenta de ${aBorrar.nombre} fue eliminada.`)
            setABorrar(null)
        } catch (err) {
            toast.error(err.message ?? "No se pudo eliminar la cuenta")
        }
    }

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-3xl font-bold text-violeta-oscuro">Usuarios</h1>

            <div className="flex flex-wrap gap-3 rounded-2xl border border-lila/30 bg-white p-4">
                <input
                    type="search"
                    value={searchParams.get("q") ?? ""}
                    onChange={(e) => setParam("q", e.target.value)}
                    placeholder="Buscar por nombre o email…"
                    aria-label="Buscar usuario por nombre o email"
                    className="campo min-w-48 flex-1"
                />
                <select
                    value={rol}
                    onChange={(e) => setParam("rol", e.target.value)}
                    aria-label="Filtrar por rol"
                    className="campo w-auto"
                >
                    <option value="">Todos los roles</option>
                    <option value="admin">admin</option>
                    <option value="user">user</option>
                </select>
            </div>

            <Estado
                estado={estado}
                error={error}
                codigo={codigo}
                recargar={recargar}
                vacio={estado === "ok" && !visibles.length && "No hay usuarios con ese filtro."}
            >
                <Tabla columnas={COLUMNAS}>
                    {visibles.map((u) => {
                        const esYo = u._id === yo?._id
                        return (
                            <Fila key={u._id}>
                                <Celda className="font-semibold text-violeta-oscuro">
                                    {u.nombre}
                                    {esYo && <span className="ml-2 text-xs font-normal text-tinta/50">(vos)</span>}
                                    <span className="block text-xs font-normal text-tinta/60 md:hidden">{u.email}</span>
                                </Celda>
                                <Celda className="hidden text-tinta/70 md:table-cell">{u.email}</Celda>
                                <Celda>
                                    <select
                                        value={u.rol}
                                        disabled={esYo}
                                        onChange={(e) => cambiarRol(u, e.target.value)}
                                        aria-label={`Rol de ${u.nombre}`}
                                        title={esYo ? "No podés cambiar tu propio rol" : undefined}
                                        className="rounded-full border border-lila/40 bg-papel px-2 py-1 text-xs font-semibold text-violeta-oscuro disabled:opacity-50"
                                    >
                                        <option value="user">user</option>
                                        <option value="admin">admin</option>
                                    </select>
                                </Celda>
                                <Celda className="hidden text-tinta/50 lg:table-cell">
                                    {u.creadoEn ? new Date(u.creadoEn).toLocaleDateString("es-AR") : "—"}
                                </Celda>
                                <Celda className="text-right">
                                    {!esYo && (
                                        <button
                                            onClick={() => setABorrar(u)}
                                            aria-label={`Eliminar cuenta de ${u.nombre}`}
                                            className="font-semibold text-red-600 hover:text-red-800"
                                        >
                                            Eliminar
                                        </button>
                                    )}
                                </Celda>
                            </Fila>
                        )
                    })}
                </Tabla>
            </Estado>

            <Confirmar
                abierto={Boolean(aBorrar)}
                titulo="¿Eliminar cuenta?"
                textoConfirmar="Sí, eliminar"
                onConfirmar={borrar}
                onCancelar={() => setABorrar(null)}
            >
                <p>
                    Se elimina la cuenta de <strong>{aBorrar?.nombre}</strong> ({aBorrar?.email}). Si tiene la sesión
                    abierta, se cierra en su próximo pedido a la API.
                </p>
            </Confirmar>
        </div>
    )
}
