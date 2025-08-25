#!/bin/bash

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

if [ ! -f .env ]; then
    echo "Creating .env file from env.example..."
    cp env.example .env
fi

echo "Starting database with Docker Compose..."
docker-compose up -d postgres

echo "Waiting for database to be ready..."
until docker-compose exec postgres pg_isready -U postgres > /dev/null 2>&1; do
    echo "Database is not ready yet, waiting..."
    sleep 2
done

echo "Database is ready! Running migrations..."
pnpm run migration:run

echo "Starting application in development mode..."
pnpm run dev
