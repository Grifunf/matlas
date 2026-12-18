FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY index.html tsconfig.json vite.config.ts ./
COPY src src
COPY public public
COPY scripts/check-release.mjs scripts/check-release.mjs
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production ATLAS_HOST=0.0.0.0 ATLAS_PORT=4173
WORKDIR /app
COPY --from=build /app/dist dist
COPY scripts/serve.mjs scripts/serve.mjs
USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=3s CMD ["node", "-e", "fetch('http://127.0.0.1:4173/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "scripts/serve.mjs"]

