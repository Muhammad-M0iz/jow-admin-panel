# Build Strapi (Node.js) container with SQLite and Meilisearch support

# Base image shared across stages
FROM node:22.13.1-alpine AS base
WORKDIR /app

# Install dependencies (including native modules) and cache npm install
FROM base AS deps
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
RUN npm ci

# Build the Strapi application and prune dev dependencies
FROM deps AS builder
ENV NODE_ENV=production
ENV NODE_OPTIONS=--max-old-space-size=4096
COPY . .

WORKDIR /app/src/plugins/form-builder
RUN npm install && npm run build
WORKDIR /app

RUN npm run build
RUN npm prune --omit=dev
RUN tar -czf node_modules.tar.gz node_modules

# Production runtime image
FROM base AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Copy built artifacts and production dependencies
COPY --from=builder /app/package.json ./
COPY --from=builder /app/package-lock.json ./
COPY --from=builder /app/node_modules.tar.gz ./node_modules.tar.gz
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/config ./config
COPY --from=builder /app/src ./src
COPY --from=builder /app/public ./public
COPY --from=builder /app/types ./types
COPY --from=builder /app/database ./database
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/favicon.png ./favicon.png

RUN tar -xzf node_modules.tar.gz \
  && rm node_modules.tar.gz \
  && mkdir -p /app/.tmp /app/public/uploads \
  && chown -R node:node /app

VOLUME ["/app/.tmp", "/app/public/uploads"]

USER node

ENV HOST=0.0.0.0
ENV PORT=1337
ENV STRAPI_DISABLE_UPDATE_NOTIFICATION=true
ENV STRAPI_TELEMETRY_DISABLED=true

EXPOSE 1337

CMD ["npm", "run", "start"]
