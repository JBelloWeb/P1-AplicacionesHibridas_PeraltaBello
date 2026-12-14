import { z } from "zod"

// Mismas reglas que back/schemas/usuarios.js: el front valida para dar respuesta
// inmediata, el back vuelve a validar porque es el único que no se puede saltear.

const email = z
    .string("El email es obligatorio")
    .trim()
    .toLowerCase()
    .min(1, "El email es obligatorio")
    .pipe(z.email("El email no es válido"))

const nombre = z
    .string("El nombre es obligatorio")
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .max(60, "El nombre puede tener hasta 60 caracteres")

const passwordSegura = z
    .string("La contraseña es obligatoria")
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .regex(/[A-Z]/, "La contraseña debe tener una mayúscula")
    .regex(/[a-z]/, "La contraseña debe tener una minúscula")
    .regex(/[0-9]/, "La contraseña debe tener un número")
    .regex(/[^A-Za-z0-9]/, "La contraseña debe tener un carácter especial")

const coinciden = {
    error: "Las contraseñas no coinciden",
    path: ["confirmPassword"]
}

export const registroSchema = z
    .object({
        nombre,
        email,
        password: passwordSegura,
        confirmPassword: z.string("Confirmá la contraseña")
    })
    .refine((datos) => datos.password === datos.confirmPassword, coinciden)

export const loginSchema = z.object({
    email,
    password: z.string("La contraseña es obligatoria").min(1, "La contraseña es obligatoria")
})

export const perfilSchema = z.object({ nombre })

export const cambioPasswordSchema = z
    .object({
        actual: z.string("La contraseña actual es obligatoria").min(1, "La contraseña actual es obligatoria"),
        password: passwordSegura,
        confirmPassword: z.string("Confirmá la contraseña nueva")
    })
    .refine((datos) => datos.password === datos.confirmPassword, coinciden)
    .refine((datos) => datos.password !== datos.actual, {
        error: "La contraseña nueva tiene que ser distinta de la actual",
        path: ["password"]
    })
