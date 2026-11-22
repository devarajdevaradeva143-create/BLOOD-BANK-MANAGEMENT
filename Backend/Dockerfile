# --- Stage 1: dependencies ---
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# --- Stage 2: runtime ---
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000
# Trust the ALB hop so req.ip is the client IP (express-rate-limit v7 needs numeric).
ENV TRUST_PROXY=1
# Shared rate limit / cache via ElastiCache when set; empty = in-memory fallback.
ENV REDIS_URL=

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Non-root user for runtime.
USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:5000/healthz || exit 1

CMD ["node", "src/index.js"]
