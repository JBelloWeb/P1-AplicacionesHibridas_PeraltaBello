import { describe, it, expect } from "vitest"
import { cambioPasswordSchema, loginSchema, perfilSchema, registroSchema } from "./usuarios.js"

const mensajes = (resultado) => resultado.error.issues.map((issue) => issue.message)

const REGISTRO_VALIDO = {
    nombre: "Vecina Prueba",
    email: "vecina@barriopoli.test",
    password: "Prueba123!",
    confirmPassword: "Prueba123!"
}

describe("registroSchema", () => {
    it("acepta un registro válido y normaliza el email (trim + minúsculas)", () => {
        const resultado = registroSchema.safeParse({ ...REGISTRO_VALIDO, email: "  Vecina@Barriopoli.TEST " })
        expect(resultado.success).toBe(true)
        expect(resultado.data.email).toBe("vecina@barriopoli.test")
    })

    it.each([
        ["corta", "La contraseña debe tener al menos 8 caracteres"],
        ["prueba123!", "La contraseña debe tener una mayúscula"],
        ["PRUEBA123!", "La contraseña debe tener una minúscula"],
        ["Pruebaaaa!", "La contraseña debe tener un número"],
        ["Prueba1234", "La contraseña debe tener un carácter especial"]
    ])("rechaza la contraseña %s: %s", (password, esperado) => {
        const resultado = registroSchema.safeParse({ ...REGISTRO_VALIDO, password, confirmPassword: password })
        expect(resultado.success).toBe(false)
        expect(mensajes(resultado)).toContain(esperado)
    })

    it("rechaza contraseñas que no coinciden y marca el error en confirmPassword", () => {
        const resultado = registroSchema.safeParse({ ...REGISTRO_VALIDO, confirmPassword: "Otra123!x" })
        expect(resultado.success).toBe(false)
        expect(resultado.error.issues[0]).toMatchObject({
            path: ["confirmPassword"],
            message: "Las contraseñas no coinciden"
        })
    })

    it("rechaza un nombre de menos de 3 caracteres y un email inválido", () => {
        const resultado = registroSchema.safeParse({ ...REGISTRO_VALIDO, nombre: "Ab", email: "no-es-email" })
        expect(mensajes(resultado)).toEqual(
            expect.arrayContaining(["El nombre debe tener al menos 3 caracteres", "El email no es válido"])
        )
    })
})

describe("loginSchema", () => {
    it("pide los dos campos con mensajes en español", () => {
        const resultado = loginSchema.safeParse({})
        expect(mensajes(resultado)).toEqual(["El email es obligatorio", "La contraseña es obligatoria"])
    })

    // Un formulario manda "" (no undefined) en un campo vacío: antes eso decía
    // "El email no es válido", que confunde a quien todavía no escribió nada.
    it("un email vacío (o solo espacios) es 'obligatorio', no 'inválido'", () => {
        const resultado = loginSchema.safeParse({ email: "   ", password: "" })
        expect(mensajes(resultado)).toEqual(["El email es obligatorio", "La contraseña es obligatoria"])
    })
})

describe("perfilSchema", () => {
    it("recorta espacios del nombre", () => {
        expect(perfilSchema.parse({ nombre: "  Vecina  " })).toEqual({ nombre: "Vecina" })
    })
})

describe("cambioPasswordSchema", () => {
    const CAMBIO = { actual: "Prueba123!", password: "Nueva456#x", confirmPassword: "Nueva456#x" }

    it("acepta un cambio válido", () => {
        expect(cambioPasswordSchema.safeParse(CAMBIO).success).toBe(true)
    })

    it("rechaza una contraseña nueva igual a la actual", () => {
        const resultado = cambioPasswordSchema.safeParse({ ...CAMBIO, password: "Prueba123!", confirmPassword: "Prueba123!" })
        expect(mensajes(resultado)).toContain("La contraseña nueva tiene que ser distinta de la actual")
    })

    it("aplica a la nueva las mismas reglas que el registro", () => {
        const resultado = cambioPasswordSchema.safeParse({ ...CAMBIO, password: "debil", confirmPassword: "debil" })
        expect(mensajes(resultado)).toContain("La contraseña debe tener al menos 8 caracteres")
    })
})
