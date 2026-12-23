FROM node:24.21.0-bookworm-slim AS build
WORKDIR /app
# The image uses Debian's Chromium, so Puppeteer must not download its own.
ENV PUPPETEER_SKIP_DOWNLOAD=true
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM node:24.21.0-bookworm-slim
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium \
  && rm -rf /var/lib/apt/lists/*
# Chromium's sandbox needs privileges a container does not have. It only opens the API's own
# letter page, with scripts off and the network blocked.
ENV NODE_ENV=production \
  PUPPETEER_SKIP_DOWNLOAD=true \
  PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
  CHROMIUM_SANDBOX=off
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-fund --no-audit && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY src/database/migrations ./src/database/migrations
COPY assets ./assets
USER node
EXPOSE 3000
# Applies migrations, seeds an empty database, then serves.
CMD ["node", "--enable-source-maps", "dist/main.js"]
