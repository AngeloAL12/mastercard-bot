FROM denoland/deno:2.3.2

ENV TZ=America/Tijuana

WORKDIR /app

COPY deno.json ./
RUN deno install

COPY src ./src
RUN deno cache src/main.ts

CMD ["deno", "run", "--allow-net", "--allow-env", "src/main.ts"]
