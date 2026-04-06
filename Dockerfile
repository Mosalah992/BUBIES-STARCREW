# ---------- build stage ----------
FROM node:20-bookworm-slim AS build
WORKDIR /repo

RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Workspace manifests (layer-cached)
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/server/package.json     ./apps/server/
COPY apps/web/package.json        ./apps/web/

RUN npm ci

# Source + schema
COPY packages/shared ./packages/shared
COPY apps/server     ./apps/server
COPY .env.example    ./.env

RUN npm run build -w @bubies/shared
RUN npm run db:generate -w @bubies/server
RUN npm run build -w @bubies/server

# ---------- runtime stage ----------
FROM node:20-bookworm-slim AS runner
WORKDIR /repo

RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV SERVER_HOST=0.0.0.0
ENV SERVER_PORT=3001

# Workspace structure
COPY --from=build /repo/package.json     ./package.json
COPY --from=build /repo/package-lock.json ./package-lock.json
COPY --from=build /repo/node_modules     ./node_modules

# Shared (compiled)
COPY --from=build /repo/packages/shared ./packages/shared

# Server (compiled + Prisma schema + prompt files + migrations)
COPY --from=build /repo/apps/server/dist          ./apps/server/dist
COPY --from=build /repo/apps/server/package.json   ./apps/server/package.json
COPY --from=build /repo/apps/server/prisma         ./apps/server/prisma
COPY --from=build /repo/apps/server/src/agent/prompts ./apps/server/src/agent/prompts

EXPOSE 3001

CMD ["node", "apps/server/dist/index.js"]
