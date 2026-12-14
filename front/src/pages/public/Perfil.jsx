import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "react-toastify"
import { useActualizarUsuario, useUsuario } from "../../context/session.context.js"
import { useApiUsuarios } from "../../services/usuarios.service.js"
import { useFetch } from "../../hooks/useFetch.js"
import { cambioPasswordSchema, perfilSchema } from "../../schemas/usuarios.js"
import Campo from "../../components/Campo.jsx"
import Estado from "../../components/Estado.jsx"

// Los errores de validación del back llegan como [{ campo, mensaje }]: se muestran
// debajo del campo correspondiente, igual que los de Zod en el front.
function mostrarErrores(err, setError, campos) {
    const propios = (err.mensajes ?? []).filter(({ campo }) => campos.includes(campo))
    propios.forEach(({ campo, mensaje }) => setError(campo, { message: mensaje }))
    if (!propios.length) toast.error(err.message ?? "No se pudo guardar")
}

function Dato({ termino, children }) {
    return (
        <div>
            <dt className="text-xs uppercase tracking-wide text-violeta/60">{termino}</dt>
            <dd className="font-semibold text-violeta-oscuro">{children}</dd>
        </div>
    )
}

function FormNombre({ nombreActual }) {
    const api = useApiUsuarios()
    const actualizarUsuario = useActualizarUsuario()
    // values (en vez de defaultValues): cuando el Context recibe el nombre nuevo, el form
    // se sincroniza solo y vuelve a "sin cambios", así el botón queda deshabilitado.
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting, isDirty }
    } = useForm({ resolver: zodResolver(perfilSchema), values: { nombre: nombreActual } })

    async function onSubmit(datos) {
        try {
            const usuario = await api.actualizarPerfil(datos)
            actualizarUsuario({ nombre: usuario.nombre })
            toast.success("Nombre actualizado.")
        } catch (err) {
            mostrarErrores(err, setError, ["nombre"])
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 rounded-3xl border border-lila/30 bg-white p-6">
            <h2 className="text-lg font-bold text-violeta-oscuro">Tu nombre</h2>
            <Campo label="Nombre" registro={register("nombre")} error={errors.nombre?.message} autoComplete="name" />
            <button type="submit" disabled={isSubmitting || !isDirty} className="btn self-start disabled:opacity-40">
                {isSubmitting ? "Guardando…" : "Guardar nombre"}
            </button>
        </form>
    )
}

const PASSWORD_VACIA = { actual: "", password: "", confirmPassword: "" }

function FormPassword() {
    const api = useApiUsuarios()
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting }
    } = useForm({ resolver: zodResolver(cambioPasswordSchema), defaultValues: PASSWORD_VACIA })

    async function onSubmit(datos) {
        try {
            await api.cambiarPassword(datos)
            // keepFieldsRef: sin esta opción reset() vacía el registro interno de campos y
            // espera que cada input se vuelva a registrar en el próximo render. Con el React
            // Compiler el JSX queda memoizado, eso no pasa, y los inputs no se vacían (ni
            // vuelven a estar conectados al form). Con la opción, reset escribe en cada input.
            reset(PASSWORD_VACIA, { keepFieldsRef: true })
            toast.success("Contraseña actualizada.")
        } catch (err) {
            if (err.status === 400 && !err.mensajes?.length) {
                setError("actual", { message: err.message })
            } else {
                mostrarErrores(err, setError, ["actual", "password", "confirmPassword"])
            }
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 rounded-3xl border border-lila/30 bg-white p-6">
            <h2 className="text-lg font-bold text-violeta-oscuro">Cambiar contraseña</h2>
            <Campo
                label="Contraseña actual"
                type="password"
                registro={register("actual")}
                error={errors.actual?.message}
                autoComplete="current-password"
            />
            <Campo
                label="Contraseña nueva"
                type="password"
                registro={register("password")}
                error={errors.password?.message}
                autoComplete="new-password"
            />
            <Campo
                label="Repetir contraseña nueva"
                type="password"
                registro={register("confirmPassword")}
                error={errors.confirmPassword?.message}
                autoComplete="new-password"
            />
            <p className="text-xs text-tinta/50">
                Al menos 8 caracteres, con mayúscula, minúscula, número y un carácter especial.
            </p>
            <button type="submit" disabled={isSubmitting} className="btn self-start disabled:opacity-40">
                {isSubmitting ? "Guardando…" : "Cambiar contraseña"}
            </button>
        </form>
    )
}

export default function Perfil() {
    const usuario = useUsuario()
    const api = useApiUsuarios()
    const { data: perfil, estado, error, codigo, recargar } = useFetch(() => api.getPerfil(), [])

    return (
        <div className="mx-auto flex max-w-2xl flex-col gap-6">
            <h1 className="text-3xl font-bold text-violeta-oscuro">Mi perfil</h1>
            <Estado estado={estado} error={error} codigo={codigo} recargar={recargar}>
                {perfil && (
                    <dl className="grid grid-cols-1 gap-4 rounded-3xl border border-lila/30 bg-white p-6 sm:grid-cols-3">
                        <Dato termino="Email">{perfil.email}</Dato>
                        <Dato termino="Rol">{perfil.rol === "admin" ? "Administrador" : "Usuario"}</Dato>
                        <Dato termino="Miembro desde">
                            {perfil.creadoEn ? new Date(perfil.creadoEn).toLocaleDateString("es-AR") : "—"}
                        </Dato>
                    </dl>
                )}
            </Estado>
            <FormNombre nombreActual={usuario.nombre} />
            <FormPassword />
        </div>
    )
}
