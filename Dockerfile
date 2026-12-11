# Tahaddi Academy Kids — production image: the website (React build) and the API (NestJS) on port 4000.
#   docker compose up -d --build      (see deploy/DEPLOIEMENT.md)

# ---- 1) website
FROM node:20-alpine AS web
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- 2) server
FROM node:20-alpine AS api
WORKDIR /src/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

# ---- 3) runtime
FROM node:20-alpine
ENV NODE_ENV=production PORT=4000 TZ=Africa/Tunis
RUN apk add --no-cache tzdata
WORKDIR /app/backend
COPY --from=api --chown=node:node /src/backend/node_modules ./node_modules
COPY --from=api --chown=node:node /src/backend/dist ./dist
COPY --from=api --chown=node:node /src/backend/seed ./seed
COPY --from=api --chown=node:node /src/backend/package.json ./
COPY --from=web --chown=node:node /src/frontend/dist /app/frontend/dist
# uploaded videos, PDFs and pictures live in a volume mounted here
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/site/howto >/dev/null || exit 1
CMD ["node", "dist/main.js"]
