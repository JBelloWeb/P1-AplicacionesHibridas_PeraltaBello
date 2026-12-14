import { Link } from "react-router"
import { useUsuario } from "../../context/session.context.js"
import { useApiBarrios } from "../../services/barrios.service.js"
import { useFetch } from "../../hooks/useFetch.js"
import MapaComunas from "../../components/MapaComunas.jsx"

function Cifra({ valor, texto }) {
    return (
        <div className="rounded-2xl border border-lila/30 bg-white px-4 py-3 text-center">
            <p className="text-3xl font-bold text-violeta-oscuro">{valor ?? "…"}</p>
            <p className="text-xs uppercase tracking-wide text-violeta/60">{texto}</p>
        </div>
    )
}

function Acceso({ to, titulo, texto }) {
    return (
        <Link to={to} className="card gap-2 p-6">
            <h2 className="text-lg font-bold text-violeta-oscuro">{titulo} →</h2>
            <p className="text-sm text-tinta/70">{texto}</p>
        </Link>
    )
}

export default function Home() {
    const usuario = useUsuario()
    const api = useApiBarrios()
    const { data: barrios } = useFetch(() => api.getBarrios(), [])

    const habitantes = barrios?.reduce((total, b) => total + (b.cantidad_habitantes ?? 0), 0)

    return (
        <div className="flex flex-col gap-12">
            <section className="flex flex-col items-center gap-5 pt-4 text-center">
                <h1 className="text-4xl font-bold text-violeta-oscuro sm:text-5xl">Barriopoli</h1>
                <p className="max-w-xl text-lg text-tinta/70">
                    Los barrios de la Ciudad de Buenos Aires en un solo lugar: cuánta gente vive, qué edificios
                    tienen y cómo llegar en subte, tren o colectivo.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    <Link to="/barrios" className="btn">
                        Explorar barrios
                    </Link>
                    {!usuario && (
                        <Link to="/registro" className="btn-sec">
                            Crear una cuenta
                        </Link>
                    )}
                </div>
            </section>

            <section aria-label="Barriopoli en números" className="mx-auto grid w-full max-w-2xl grid-cols-3 gap-3">
                <Cifra valor={barrios?.length} texto="barrios" />
                <Cifra valor={15} texto="comunas" />
                <Cifra
                    valor={habitantes ? `${(habitantes / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M` : undefined}
                    texto="habitantes"
                />
            </section>

            <section className="flex flex-col gap-4">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-violeta-oscuro">Elegí una comuna</h2>
                    <p className="text-sm text-tinta/60">Tocá una comuna del mapa para ver sus barrios.</p>
                </div>
                <MapaComunas />
            </section>

            <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <Acceso
                    to="/barrios?orden=antiguedad"
                    titulo="Los más antiguos"
                    texto="Ordená los barrios por año de fundación y recorré la historia de la ciudad."
                />
                <Acceso
                    to="/barrios?orden=habitantes"
                    titulo="Los más poblados"
                    texto="Compará cuánta gente vive en cada barrio."
                />
                {usuario ? (
                    <Acceso
                        to="/clientes"
                        titulo="Clientes"
                        texto="Mirá qué clientes trabajan en cada barrio."
                    />
                ) : (
                    <Acceso
                        to="/login"
                        titulo="Ingresá"
                        texto="Con una cuenta también ves los clientes y en qué barrios están."
                    />
                )}
            </section>
        </div>
    )
}
