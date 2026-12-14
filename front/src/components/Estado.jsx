import { Link } from "react-router"
import Cargando from "./Cargando.jsx"

export default function Estado({ estado, error, codigo, recargar, volver, vacio, children }) {
    if (estado === "cargando") return <Cargando />

    if (estado === "error") {
        const noExiste = codigo === 404
        return (
            <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
                <p className="text-lg font-semibold text-violeta-oscuro">
                    {noExiste ? "No encontramos lo que buscabas." : "No pudimos cargar esta información."}
                </p>
                <p className="text-sm text-tinta/60">{error ?? "Algo salió mal."}</p>
                <div className="flex flex-wrap justify-center gap-3">
                    {!noExiste && recargar && (
                        <button onClick={recargar} className="btn text-sm">
                            Reintentar
                        </button>
                    )}
                    {volver && (
                        <Link to={volver.to} className="btn-sec text-sm">
                            {volver.texto}
                        </Link>
                    )}
                </div>
            </div>
        )
    }

    if (vacio) {
        return <div className="py-16 text-center text-violeta/60">{vacio}</div>
    }

    return children
}
