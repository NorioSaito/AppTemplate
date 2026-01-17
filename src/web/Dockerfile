# Stage 1: Base - Common base image with Node.js and pnpm
FROM node:24.12.0-alpine AS base

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate

# Set working directory to workspace root
WORKDIR /workspaces/RealDine

# Copy workspace configuration files
COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml* ./
COPY .npmrc* ./

# Stage 2: Development - For development environment
FROM base AS development

# Copy package files for all workspace packages
COPY src/shared/package.json ./src/shared/
COPY src/web/package.json ./src/web/

# Install all dependencies (including devDependencies)
RUN pnpm install --frozen-lockfile

# Set working directory to web
WORKDIR /workspaces/RealDine/src/web

# Expose port 3000
EXPOSE 3000

# Start development server
CMD ["pnpm", "debug"]

# Stage 3: Builder - For building the application
FROM base AS builder

# Copy package files for all workspace packages
COPY src/shared/package.json ./src/shared/
COPY src/web/package.json ./src/web/

# Install all dependencies (including devDependencies for build)
RUN pnpm install --frozen-lockfile

# Copy source code
COPY src/shared ./src/shared
COPY src/web ./src/web

# Copy .env file for build-time environment variables (NEXT_PUBLIC_*)
# .dockerignore already excludes .env.development, .env.local, etc.
COPY src/web/.env ./src/web/.env

# Set working directory to web
WORKDIR /workspaces/RealDine/src/web

# Build the application
RUN pnpm build

# Stage 4: Production - For production environment
FROM base AS production

# Copy package files for all workspace packages
COPY src/shared/package.json ./src/shared/
COPY src/web/package.json ./src/web/

# Install only production dependencies
RUN pnpm install --frozen-lockfile --prod

# Copy built application from builder stage
COPY --from=builder /workspaces/RealDine/src/web/.next ./src/web/.next
COPY --from=builder /workspaces/RealDine/src/web/public ./src/web/public
COPY --from=builder /workspaces/RealDine/src/web/package.json ./src/web/
COPY --from=builder /workspaces/RealDine/src/web/next.config.ts ./src/web/
COPY --from=builder /workspaces/RealDine/src/web/tsconfig.json ./src/web/
COPY --from=builder /workspaces/RealDine/src/web/postcss.config.mjs ./src/web/
COPY --from=builder /workspaces/RealDine/src/shared ./src/shared

# Copy only .env file
# .dockerignore ensures .env.development, .env.local, etc. are excluded
# If .env doesn't exist, this will fail (which is appropriate for production)
COPY src/web/.env ./src/web/.env

# Set working directory to web
WORKDIR /workspaces/RealDine/src/web

# Expose port 3000
EXPOSE 3000

# Start production server
CMD ["pnpm", "start"]
