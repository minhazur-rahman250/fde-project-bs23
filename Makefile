# Build and Test adds e2e/ to these targets.
.PHONY: install lint audit openapi build test test-api test-web up down

install:
	cd api && npm ci
	cd web && npm ci

lint:
	cd api && npm run lint
	cd web && npm run lint

audit:
	cd api && npm audit --audit-level=high
	cd web && npm audit --audit-level=high

# The API's contract, and the web app's types made from it.
openapi:
	cd api && npm run openapi
	cd web && npm run types

# Fails when the web app is larger than its limit.
build:
	cd api && npm run build
	cd web && npm run build

test: test-api test-web

test-api:
	cd api && npm test

test-web:
	cd web && npm test

up:
	docker compose up --build

down:
	docker compose down
