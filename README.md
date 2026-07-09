# mc-rate-bot

Hice este repo porque me gusta saber a cuánto está el dólar en Mastercard y me da flojera entrar a su página — mucho paso para hacer siempre lo mismo.

Básicamente lo que hace es una petición HTTP a Mastercard con la currency y el monto, y me llega directamente a un bot de Telegram cada mañana a las 7am.

## Cómo funciona

1. Un cron dispara a las 7am (hora Mexicali)
2. Consulta el endpoint público de la calculadora de Mastercard
3. Manda el resultado al chat de Telegram

```
💵 USD → MXN (Mastercard): $17.4958 — 2026-07-08
```

## Setup

Crea un `.env` con:

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

Correr local:

```bash
deno task start    # arranca el cron
deno task now      # consulta inmediata
```

Con Docker:

```bash
docker build -t mc-rate-bot .
docker run --env-file .env mc-rate-bot
```

## Stack

- Deno + TypeScript
- `fetch` nativo, `node-cron`
- Docker (desplegado en VPS vía Dokploy)
