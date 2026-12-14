import { useServidorLento } from "../services/servidor.js"

export default function AvisoServidor() {
    const lento = useServidorLento()

    return (
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
            {lento && (
                <p className="max-w-md rounded-2xl bg-tinta px-5 py-3 text-center text-sm text-white shadow-lg">
                    <span className="font-semibold text-durazno">Despertando el servidor…</span> La API está en un hosting
                    gratuito que se apaga cuando nadie la usa. La primera carga puede tardar hasta un minuto.
                </p>
            )}
        </div>
    )
}
