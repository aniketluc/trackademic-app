# --- Stage 1: Build & Dependencies ---
FROM node:24-alpine AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml ./

# Install ALL dependencies (including devDeps for building)
# RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
#     pnpm install --frozen-lockfile
# For docker 
RUN pnpm install --frozen-lockfile 

COPY . .
# Run build if you have a build step (e.g., Vite/TypeScript)
RUN pnpm run build 

# Remove devDependencies to keep the node_modules slim for the final stage
RUN pnpm prune --prod

# --- Stage 2: Final Runtime ---
FROM node:24-alpine AS runner

ENV NODE_ENV=production

WORKDIR /app

# Install ONLY the bare minimum runtime libs if needed (often none for pure node)
# We clean the cache immediately
RUN rm -rf /var/cache/apk/* /tmp/*

# Copy only the production node_modules and built files from the builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist ./dist 
# (Adjust 'dist' above to your actual build folder, or copy '.' if no build step)

EXPOSE 5000

# Use 'node' directly for production instead of pnpm to save space/memory
CMD ["node", "dist/src/server.js"]