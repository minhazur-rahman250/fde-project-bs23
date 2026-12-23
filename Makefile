# Unit 2 adds web/ and Build and Test adds e2e/ to these targets.
.PHONY: install lint audit openapi test test-api up down

install:
	cd api && npm ci

lint:
	cd api && npm run lint

audit:
	cd api && npm audit --audit-level=high

openapi:
	cd api && npm run openapi

test: test-api

test-api:
	cd api && npm test

up:
	docker compose up --build

down:
	docker compose down
