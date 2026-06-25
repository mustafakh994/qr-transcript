FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY server ./server
RUN npm run build:server

FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist-server ./dist-server

ENV NODE_ENV=production
ENV PORT=3001
ENV API_ONLY=true
ENV DATA_DIR=/app/data

EXPOSE 3001

VOLUME ["/app/data"]

CMD ["node", "dist-server/index.js"]
