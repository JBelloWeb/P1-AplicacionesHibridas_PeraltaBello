import { Link } from "react-router"

export default function EnlacePanel({ to, texto = "Editar en el panel" }) {
    return (
        <Link to={to} className="btn-sec text-sm">
            {texto} →
        </Link>
    )
}
