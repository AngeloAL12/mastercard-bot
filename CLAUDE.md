# mc-rate-bot — Bot de Telegram para tipo de cambio Mastercard

## Objetivo

Bot que consulta el tipo de cambio USD → MXN publicado por Mastercard y lo
manda por Telegram todos los días a primera hora (7am), para no tener que
entrar manualmente a la calculadora de Mastercard.

## Stack

- Node.js + TypeScript
- `axios` para HTTP
- `node-cron` para la tarea programada
- `dotenv` para config
- Docker (imagen contenida corriendo el proceso con el cron adentro)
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
3. **Comando manual opcional**: si se usa `node-telegram-bot-api` o polling
   simple, soportar un comando `/rate` para consultar on-demand sin esperar
   al cron de las 7am (nice-to-have, no crítico).

## Configuración (.env)

```
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

- `TELEGRAM_BOT_TOKEN`: se obtiene creando un bot con @BotFather en Telegram
- `TELEGRAM_CHAT_ID`: el chat donde se debe mandar el mensaje (puede ser el
  chat personal de Angelo con el bot, obtenido vía `getUpdates` después de
  mandarle un primer mensaje al bot)

## Estructura de archivos sugerida

```
mc-rate-bot/
├── src/
│   ├── mastercardRate.ts   # cliente del endpoint de Mastercard
│   ├── telegram.ts         # helper para mandar mensajes por Telegram
│   ├── cron.ts             # definición del cron job (7am America/Tijuana)
│   └── index.ts            # entry point, arranca el cron
├── .env
├── package.json
├── tsconfig.json
├── Dockerfile
└── .dockerignore
```

## Despliegue

- VPS propio, contenedorizado con Docker para desplegar vía **Dokploy**.
- El proceso Node corre de forma persistente (no es un cron del SO, sino
  `node-cron` corriendo dentro del propio proceso Node en foreground), así
  que el contenedor solo necesita mantenerse vivo — no requiere `cron`
  del sistema operativo ni supervisor externo tipo PM2.
- `Dockerfile` multi-stage: build de TypeScript en una etapa, imagen final
  ligera (`node:20-alpine` o similar) solo con `dist/` + `node_modules`
  de producción.
- Variables de entorno (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) se
  configuran directamente en Dokploy (no se sube el `.env` al repo).
- Zona horaria del contenedor debe fijarse a `America/Tijuana` (o el cron
  debe especificarla explícitamente en `node-cron`) para que el 7am sea
  hora local y no UTC.
- Healthcheck opcional: endpoint HTTP simple (`GET /health`) si se quiere
  que Dokploy monitoree que el proceso sigue vivo, aunque no es
  estrictamente necesario para un bot sin tráfico entrante.

## Fuera de alcance (por ahora)

- Página web / frontend — se descartó a favor de notificación push directa
  por Telegram, ya que el objetivo es no tener que entrar a consultar nada
  manualmente.
- Histórico de rates / base de datos — si en el futuro se quiere graficar
  tendencia, se puede agregar SQLite simple para loggear cada consulta diaria.
