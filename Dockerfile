# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --loglevel=error

COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY libs ./libs
COPY apps ./apps

RUN npx nest build

FROM node:22-alpine AS runner
WORKDIR /app

ARG SERVICE=gateway
ENV NODE_ENV=production
ENV SERVICE=${SERVICE}

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund --loglevel=error

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/libs/proto ./libs/proto

EXPOSE 3000
EXPOSE 50051

CMD ["sh", "-c", "node dist/apps/${SERVICE}/main.js"]
