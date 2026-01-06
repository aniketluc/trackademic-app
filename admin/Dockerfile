# --- Stage 1: Build ---
FROM node:24-alpine AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml ./

# Use cache mount for faster installs
# RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
#     pnpm install --frozen-lockfile

RUN pnpm install --frozen-lockfile

COPY . .
# Vite builds the production files into the 'dist' folder
RUN pnpm run build 

# --- Stage 2: Serve with Nginx ---
FROM nginx:alpine AS runner

# Copy the 'dist' folder from the builder to Nginx's html folder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy a custom nginx config if you use React Router
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]