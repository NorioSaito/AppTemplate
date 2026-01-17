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
COPY src/api/package.json ./src/api/

# Install all dependencies (including devDependencies)
RUN pnpm install --frozen-lockfile

# Rebuild native modules (bcrypt, etc.) to ensure they are built for the container's platform
RUN pnpm --filter api rebuild bcrypt || true

# Set working directory to api
WORKDIR /workspaces/RealDine/src/api

# Expose port 3001
EXPOSE 3001

# Start development server
CMD ["pnpm", "start:debug"]

# Stage 3: Builder - For building the application
FROM base AS builder

# Copy package files for all workspace packages
COPY src/shared/package.json ./src/shared/
COPY src/api/package.json ./src/api/

# Install all dependencies (including devDependencies for build)
RUN pnpm install --frozen-lockfile

# Rebuild native modules (bcrypt, etc.) to ensure they are built for the container's platform
RUN pnpm --filter api rebuild bcrypt || true

# Copy source code
COPY src/shared ./src/shared
COPY src/api ./src/api

# Copy .env file for build (production env file)
# .dockerignore already excludes .env.development, .env.local, etc.
COPY src/api/.env ./src/api/.env

# Set working directory to api
WORKDIR /workspaces/RealDine/src/api

# Build the application
RUN pnpm build

# Stage 4: Production - For production environment
FROM base AS production

# Copy package files for all workspace packages
COPY src/shared/package.json ./src/shared/
COPY src/api/package.json ./src/api/

# Install only production dependencies
RUN pnpm install --frozen-lockfile --prod

# Rebuild native modules (bcrypt, etc.) to ensure they are built for the container's platform
RUN pnpm --filter api rebuild bcrypt || true

# Copy built application from builder stage
COPY --from=builder /workspaces/RealDine/src/api/dist ./src/api/dist
COPY --from=builder /workspaces/RealDine/src/api/package.json ./src/api/
COPY --from=builder /workspaces/RealDine/src/api/nest-cli.json ./src/api/
COPY --from=builder /workspaces/RealDine/src/shared ./src/shared

# Copy only .env file (not .env.development)
COPY src/api/.env ./src/api/.env

# Set working directory to api
WORKDIR /workspaces/RealDine/src/api

# Expose port 3001
EXPOSE 3001

# Start production server
CMD ["pnpm", "start:prod"]
