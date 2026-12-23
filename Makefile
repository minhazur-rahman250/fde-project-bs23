.PHONY: install lint audit openapi build test test-api test-web test-e2e test-docker up down

install:
	cd api && npm ci
	cd web && npm ci
	cd e2e && npm ci

lint:
	cd api && npm run lint
	cd web && npm run lint
	cd e2e && npm run lint

audit:
	cd api && npm audit --audit-level=high
	cd web && npm audit --audit-level=high
	cd e2e && npm audit --audit-level=high

# The API's contract, and the web app's types made from it.
openapi:
	cd api && npm run openapi
	cd web && npm run types

# Fails when the web app is larger than its limit.
build:
	cd api && npm run build
	cd web && npm run build

test: test-api test-web test-e2e

test-api:
	cd api && npm test

test-web:
	cd web && npm test

# Starts its own app on ports 3100 and 5174, with a database in memory.
test-e2e:
	cd e2e && npm run browser && npm test

# Speed and container checks; needs Docker, and is not part of "make test".
test-docker:
	cd e2e && npm run browser && npm run test:docker

up:
	docker compose up --build

down:
	docker compose down
