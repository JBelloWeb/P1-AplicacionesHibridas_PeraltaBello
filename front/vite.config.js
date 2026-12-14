import { defineConfig } from "vitest/config"
import react, { reactCompilerPreset } from "@vitejs/plugin-react"
import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
    plugins: [
        react(),
        babel({ presets: [reactCompilerPreset()] }),
        tailwindcss()
    ],
    // Vitest usa esta misma configuración: los tests corren con el React Compiler
    // activado, igual que la app (así detectan problemas como el de reset() en Perfil).
    test: {
        environment: "jsdom",
        setupFiles: ["./src/test/setup.js"],
        include: ["src/**/*.{test,spec}.{js,jsx}"],
        coverage: {
            provider: "v8",
            reportsDirectory: "coverage",
            include: ["src/**/*.{js,jsx}"],
            exclude: ["src/main.jsx", "src/**/*.test.{js,jsx}", "src/test/**"]
        }
    }
})
