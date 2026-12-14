import { useNavigate, useParams } from "react-router"
import { toast } from "react-toastify"
import { useApiClientes } from "../../../services/clientes.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"
import ClienteForm from "./ClienteForm.jsx"

export default function EditarCliente() {
    const { id } = useParams()
    const api = useApiClientes()
    const navigate = useNavigate()

    const { data: cliente, estado, error, codigo, recargar } = useFetch(() => api.getCliente(id), [id])

    async function onSubmit(datos) {
        await api.reemplazarCliente(id, datos)
        toast.success("Cliente actualizado.")
        navigate(`/admin/clientes/${id}`)
    }

    return (
        <Estado estado={estado} error={error} codigo={codigo} recargar={recargar} volver={{ to: "/admin/clientes", texto: "Volver a clientes" }}>
            {cliente && (
                <ClienteForm
                    titulo={`Editar: ${cliente.nombre}`}
                    valoresIniciales={cliente}
                    onSubmit={onSubmit}
                    cancelar={`/admin/clientes/${id}`}
                />
            )}
        </Estado>
    )
}
