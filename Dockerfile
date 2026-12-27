# API server (../server) for hosting (Railway, Render, Fly.io…). The Expo app is NOT built here;
# the server only reuses shared, plain-TypeScript files from src/ (types, data, lib, constants).
FROM node:24-slim

WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev

COPY server/ server/
COPY src/types/ src/types/
COPY src/data/ src/data/
COPY src/lib/ src/lib/
COPY src/constants/ src/constants/

WORKDIR /app/server
# SQLite database + uploaded photos live in DATA_DIR: mount a persistent volume there.
ENV NODE_ENV=production \
    DATA_DIR=/data \
    PORT=4000
EXPOSE 4000
CMD ["npx", "tsx", "src/index.ts"]
