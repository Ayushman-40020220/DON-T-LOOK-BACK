# Stage 1: Build the Vite + Three.js frontend
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Minimal production server (serves dist/ + Socket.IO co-op relay)
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY server ./server

ENV PORT=3001
EXPOSE 3001

CMD ["node", "server/index.mjs"]
