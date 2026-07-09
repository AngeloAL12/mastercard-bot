# mc-rate-bot — Bot de Telegram para tipo de cambio Mastercard

## Objetivo

Bot que consulta el tipo de cambio USD → MXN publicado por Mastercard y lo
manda por Telegram todos los días a primera hora (7am), para no tener que
entrar manualmente a la calculadora de Mastercard.

## Stack

- Deno + TypeScript (sin build step, corre .ts directo)
- `fetch` nativo para HTTP
- `node-cron` (vía npm compat de Deno) para la tarea programada
- Docker (imagen `denoland/deno`, single-stage)
- Telegram Bot API (HTTP directo, no requiere librería pesada)

## Fuente de datos: endpoint de Mastercard

Endpoint público, sin autenticación, usado por el widget de la calculadora
oficial (confirmado inspeccionando el Network tab del navegador):

```
GET https://www.mastercard.com/marketingservices/public/mccom-services/currency-conversions/conversion-rates
```

### Query params

| Param                         | Valor        | Notas                                                                                              |
| ----------------------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| `exchange_date`               | `0000-00-00` | Placeholder especial: le pide a Mastercard el rate más reciente disponible. No usar la fecha real. |
| `transaction_currency`        | `USD`        | Moneda origen                                                                                      |
| `cardholder_billing_currency` | `MXN`        | Moneda destino                                                                                     |
| `bank_fee`                    | `0`          | Comisión del banco, dejar en 0                                                                     |
| `transaction_amount`          | `1`          | Monto base                                                                                         |

### Headers recomendados

```
User-Agent: Mozilla/5.0
Referer: https://www.mastercard.com/global/en/personal/get-support/currency-exchange-rate-converter.html
```

(Probablemente no sean estrictamente necesarios ya que es un endpoint
público, pero se incluyen por si acaso hay validación de origen.)

### Respuesta esperada

```json
{
  "data": {
    "conversionRate": "17.4958000",
    "crdhldBillAmt": "17.4958000",
    "crdhldBillCurr": "MXN",
    "fxDate": "2026-07-08",
    "transAmt": "1",
    "transCurr": "USD"
  }
}
```

El campo relevante es `data.conversionRate` (string, convertir a número).
`data.fxDate` sirve para confirmar que el rate es del día y no uno viejo
cacheado.

## Funcionalidad

1. **Consulta programada**: cron diario a las 7:00 AM (hora de Mexicali,
   zona horaria `America/Tijuana`) que:
   - Llama al endpoint de Mastercard
   - Formatea un mensaje simple: `💵 USD → MXN (Mastercard): $17.4958 — 2026-07-08`
   - Lo manda por Telegram al chat configurado
2. **Manejo de errores**: si el endpoint falla o la fecha (`fxDate`) viene
   desfasada más de 1 día respecto a hoy, mandar un mensaje de aviso en vez
   de fallar en silencio (ej. "⚠️ No pude obtener el tipo de cambio hoy").
3. **Ejecución manual**: `deno task now` para consultar on-demand sin
   esperar al cron de las 7am.

## Configuración (.env)

```
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

- `TELEGRAM_BOT_TOKEN`: se obtiene creando un bot con @BotFather en Telegram
- `TELEGRAM_CHAT_ID`: el chat donde se debe mandar el mensaje (puede ser el
  chat personal de Angelo con el bot, obtenido vía `getUpdates` después de
  mandarle un primer mensaje al bot)

Deno carga `.env` automáticamente con el flag `--env` (configurado en
`deno.json` tasks). En Docker/Dokploy las variables se inyectan directo
al contenedor.

## Estructura de archivos

```
mc-rate-bot/
├── src/
│   ├── mastercard_rate.ts  # cliente del endpoint de Mastercard
│   ├── telegram.ts         # helper para mandar mensajes por Telegram
│   ├── cron.ts             # definición del cron job (7am America/Tijuana)
│   └── main.ts             # entry point, arranca el cron
├── deno.json               # tasks, import map, compiler options
├── Dockerfile
├── .dockerignore
└── .env                    # solo local, gitignored
```

## Tasks

```bash
deno task start   # arranca el cron (modo normal)
deno task now     # consulta inmediata y exit
```

## Despliegue

- VPS propio, contenedorizado con Docker para desplegar vía **Dokploy**.
- El proceso Deno corre de forma persistente (no es un cron del SO, sino
  `node-cron` corriendo dentro del propio proceso en foreground), así
  que el contenedor solo necesita mantenerse vivo.
- `Dockerfile` single-stage: imagen `denoland/deno`, copia source y
  cachea dependencias. No hay build step porque Deno corre TypeScript
  directo.
- Variables de entorno (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) se
  configuran directamente en Dokploy (no se sube el `.env` al repo).
- Zona horaria del contenedor se fija a `America/Tijuana` vía `ENV TZ`,
  y el cron la especifica explícitamente en `node-cron` para que el 7am
  sea hora local y no UTC.

## Fuera de alcance (por ahora)

- Página web / frontend — se descartó a favor de notificación push directa
  por Telegram, ya que el objetivo es no tener que entrar a consultar nada
  manualmente.
- Histórico de rates / base de datos — si en el futuro se quiere graficar
  tendencia, se puede agregar SQLite simple para loggear cada consulta diaria.
