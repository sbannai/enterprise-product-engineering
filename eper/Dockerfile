# Build and package the minimal EPER API runtime.
# This image is for controlled UAT hosting only; it does not authorize release.
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY apps ./apps
COPY packages ./packages
COPY contracts ./contracts
COPY requirements ./requirements
RUN npm run build

# Install the pinned, checksum-verified SOPS release for Linux AMD64.
FROM debian:bookworm-slim AS sops
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && curl -fsSL https://github.com/getsops/sops/releases/download/v3.13.2/sops-v3.13.2.linux.amd64 -o /usr/local/bin/sops \
    && echo "154dfe4cd70554bdd82b98e4cd4acf191d43d01ead6f00a73477aa44c4ac42ef  /usr/local/bin/sops" | sha256sum -c - \
    && chmod 0755 /usr/local/bin/sops \
    && rm -rf /var/lib/apt/lists/*

FROM node:20-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080
WORKDIR /app
COPY --from=sops /usr/local/bin/sops /usr/local/bin/sops
ARG EPER_BUILD_ID
ENV EPER_BUILD_ID=${EPER_BUILD_ID}
COPY package.json package-lock.json ./
# Runtime needs the production pg driver for the PostgreSQL payment store and migration runner.
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/packages/payments/migrations ./packages/payments/migrations
# Worker startup and fresh-runtime migrations need the capability-owned schemas.
COPY --from=build /app/packages/capabilities/migrations ./packages/capabilities/migrations
COPY --from=build /app/packages/application-data/migrations ./packages/application-data/migrations
COPY --from=build /app/packages/workflows/migrations ./packages/workflows/migrations
# Ship encrypted configuration only; inject the age identity at runtime.
COPY --chown=node:node config/private-enquiry.enc.json ./config/private-enquiry.enc.json
COPY scripts ./scripts
USER node
EXPOSE 8080
CMD ["node", "dist/apps/api/main.js"]
