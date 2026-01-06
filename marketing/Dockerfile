# --- Stage 1: Build ---
FROM node:24-alpine AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /app

# Copy lockfile and package.json first to leverage layer caching
COPY package.json pnpm-lock.yaml ./

# Use cache mount for pnpm store to speed up subsequent builds
# RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
#     pnpm install --frozen-lockfile
RUN pnpm install --frozen-lockfile

COPY . .

# Build Astro to the 'dist' folder
RUN pnpm run build 

# --- Stage 2: Serve with Nginx ---
FROM nginx:alpine AS runner

# Copy the built static files
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy our custom compressed Nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]