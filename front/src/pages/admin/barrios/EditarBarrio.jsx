import { useNavigate, useParams } from "react-router"
import { toast } from "react-toastify"
import { useApiBarrios } from "../../../services/barrios.service.js"
import { useFetch } from "../../../hooks/useFetch.js"
import Estado from "../../../components/Estado.jsx"
import BarrioForm from "./BarrioForm.jsx"

export default function EditarBarrio() {
    const { id } = useParams()
    const api = useApiBarrios()
    const navigate = useNavigate()

    const { data: barrio, estado, error, codigo, recargar } = useFetch(() => api.getBarrio(id), [id])

    async function onSubmit(datos) {
        await api.reemplazarBarrio(id, datos)
        toast.success("Barrio actualizado.")
        navigate("/admin/barrios")
    }

    return (
        <Estado estado={estado} error={error} codigo={codigo} recargar={recargar} volver={{ to: "/admin/barrios", texto: "Volver a barrios" }}>
            {barrio && (
                <BarrioForm
                    titulo={`Editar: ${barrio.nombre}`}
                    valoresIniciales={barrio}
                    onSubmit={onSubmit}
                    cancelar="/admin/barrios"
                />
            )}
        </Estado>
    )
}
