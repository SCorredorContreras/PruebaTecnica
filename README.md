# Prueba técnica: disponibilidad de tiendas

Dashboard con el histórico de tiendas visibles y un chat que responde preguntas sobre esos datos, para quien necesita ver qué pasó y cuándo sin revisar CSV.

**Aplicación:** https://ai-powered-dashboard-xi.vercel.app/

## Problema

Los datos llegan en 201 CSV sueltos, con una medición cada 10 segundos, timestamps repetidos y horas sin medir. Así es difícil ver cuándo hubo una caída real y distinguirla de un rato sin monitoreo.

Se considera resuelto si una persona puede ver la serie, encontrar los incidentes y preguntar en español, con cifras que salen de los datos.

Supuesto: la métrica original, `synthetic_monitoring_visible_stores`, cuenta tiendas visibles en total.

## Solución

1. Un script une los 201 CSV en una sola serie limpia: 67.135 mediciones del 1 al 11 de febrero de 2026, en hora de Colombia.
2. Una API en FastAPI calcula resumen, serie, incidentes y cobertura con funciones puras de pandas.
3. El dashboard en React muestra indicadores, valor real contra esperado, incidentes y huecos, con filtro de fechas.
4. En el chat, el LLM interpreta la pregunta y elige una herramienta; el código valida los argumentos y calcula la cifra. Cada respuesta muestra el dato consultado.

| Carpeta | Contenido |
| --- | --- |
| `Archivo/` | Datos originales, solo lectura |
| `backend/` | Limpieza de datos, métricas, API y chat |
| `frontend/` | Dashboard y panel de chat |

## Decisiones

| Decisión | Alternativa descartada | Por qué |
| --- | --- | --- |
| Tool calling | RAG con embeddings | Las preguntas piden cálculos, no buscar textos parecidos. |
| Incidente = más de 30 % bajo la mediana del mismo minuto en otros días, durante 5 min o más, desde las 09:00 | Un umbral fijo de tiendas | El total cambia mucho según la hora. Antes de las 09:00 los valores son bajos y darían falsas alarmas. |
| Sensibilidad ajustable en el dashboard: 20, 25 o 30 % (16, 9 y 2 incidentes). El chat usa siempre 30 % | Un solo umbral | Más sensible detecta más caídas, pero también más falsas alarmas. |
| Mediana para la hora pico | Promedio | Un solo incidente hunde el promedio de su hora: movía el pico de las 16:00 a las 17:00. |
| Días incompletos al final, fuera del ranking | Ordenar todos los días juntos | Les faltan horas y su promedio no es comparable. Son el 8 y el 11 de febrero. |
| Huecos = sin datos | Interpolar o rellenar con 0 | No medir no es lo mismo que tener 0 tiendas. |
| Eliminar los 6 ceros pegados a un hueco | Dejar todos los ceros o quitarlos todos | Son arranques y cierres del monitoreo. Un 0 entre datos continuos se conserva: sería una caída real. |
| Un solo despliegue, sin base de datos | Servicios separados y una base de datos | La muestra es pequeña y fija; cabe en un CSV de 2 MB. |

## Cómo correrlo

### Requisitos

- Node.js 24 y pnpm 11
- [uv](https://docs.astral.sh/uv/), que instala Python 3.12 si hace falta
- Una API key de Gemini, solo para el chat

### Variables de entorno

Copia `.env.example` a `.env` y completa los valores. El `.env` no se sube al repositorio.

```bash
cp .env.example .env
```

| Variable | Descripción |
| --- | --- |
| `LLM_BASE_URL` | URL del proveedor, compatible con la API de OpenAI |
| `LLM_API_KEY` | Clave del proveedor |
| `LLM_MODEL` | Modelo principal |
| `LLM_FALLBACK_MODELS` | Modelos de respaldo, separados por comas (opcional) |
| `LLM_REASONING_EFFORT` | Nivel de razonamiento, si el modelo lo admite (opcional) |
| `LLM_TIMEOUT_MS` | Espera máxima por llamada, en milisegundos (30000 si se omite) |

Sin estas variables el dashboard funciona y el chat responde que no está configurado.

### Instalación y ejecución

```bash
pnpm install
uv sync --directory backend
pnpm dev   # http://localhost:5173
```

Para regenerar los datos limpios desde `Archivo/`:

```bash
uv run --directory backend python -m scripts.build_dataset
```

### Pruebas

```bash
pnpm test    # backend y fechas del front, sin red
pnpm build   # tipos y build del front
uv run --directory backend python -m scripts.smoke_chat   # chat con el LLM real, gasta cuota
```

`vercel.json` define el despliegue de front y back en un solo proyecto de Vercel. Las variables `LLM_*` se configuran allí.

## Uso de IA

- **Análisis y revisión:** Claude se usó para entender el reto, revisar los datos, discutir decisiones y probar la app publicada.
- **Desarrollo:** Claude Code escribió el código y los tests a partir de instrucciones por etapas: esqueleto, datos, API y chat, dashboard, y ajustes. Cada etapa fijaba por adelantado las cifras que debían salir y se cerraba con los tests en verde.
- **En la aplicación:** Gemini responde el chat mediante tool calling. Si un modelo falla por tiempo de espera, límite de uso o error del servidor, se usa el siguiente.
- **Control:** los tests comparan los resultados con cifras conocidas de los datos reales, y una prueba aparte hace 11 preguntas al LLM real, cuyas respuestas se revisan a mano.

## Limitaciones y siguientes pasos

### Limitaciones

- Solo hay 11 días de datos, así que lo esperado se calcula con pocos días.
- Lo esperado mezcla días hábiles y fines de semana.
- El 2 de febrero estuvo un 24 % bajo lo esperado desde las 09:00, pero ningún minuto cruzó el umbral del 30 % y no aparece como incidente.
- La métrica es un total: no hay detalle por tienda o ciudad, ni causas.
- Que la unidad sea "tiendas visibles" es un supuesto a partir del nombre de la métrica.
- El chat tiene en su prompt un calendario fijo con el día de la semana de estos 11 días. Con otros datos hay que actualizarlo.
- Hay dos formas de promediar: el resumen de un rango usa todas las mediciones; el ranking y la comparación de días usan la mediana de cada minuto. Difieren cerca de 0,1 % (hasta 0,23 % según el día), así que el mismo día puede mostrar dos promedios casi iguales.
- El chat no tiene límite de uso: con la URL pública, cualquiera podría gastar la cuota del LLM.

### Siguientes pasos

1. Limitar el uso del chat.
2. Con más semanas de datos, comparar cada día con el mismo día de la semana.
3. Avisar también de días bajos de forma sostenida, como el 2 de febrero.
4. Confirmar la definición de la métrica con quien la genera.
