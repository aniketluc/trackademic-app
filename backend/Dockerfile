FROM node:24-alpine

# Install pnpm
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /app

# Copy pnpm files
COPY package.json pnpm-lock.yaml ./

# Use cache mount for fast installs
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile

# Copy source code
COPY . .

EXPOSE 5000

# Dev command with hot reload
CMD ["pnpm", "run", "dev"]