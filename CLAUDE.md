# Disponibilidad de tiendas

Dashboard + chatbot con tool calling. `backend/` FastAPI (uv), `frontend/` React + Vite + TS (pnpm). Se despliega con Vercel Services (`vercel.json`); Vercel no quita el prefijo `/api`, así que las rutas de FastAPI lo incluyen.

## Comandos

- Instalar: `pnpm install` y `uv sync --directory backend`
- Desarrollo: `pnpm dev` (front en :5173, back en :8000)
- Pruebas: `pnpm test`
- Prueba del chat con el LLM real (gasta cuota): `uv run --directory backend python -m scripts.smoke_chat`
- Regenerar el dataset desde `Archivo/`: `uv run --directory backend python -m scripts.build_dataset`
- Build del front: `pnpm build`

## Reglas

- Nombres claros, funciones pequeñas, sin valores mágicos, errores explícitos, configuración por entorno.
- El LLM interpreta la pregunta; el código calcula las cifras. Nunca al revés.
- Sin dependencias nuevas sin avisar.
- Un paso está listo cuando su prueba pasa y muestras el comando y su salida.
- `Archivo/` es solo lectura. No modifiques `.env` ni imprimas sus valores.
