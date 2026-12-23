.PHONY: install lint audit openapi build test up down

install:
	cd api && npm ci

lint:
	cd api && npm run lint

audit:
	cd api && npm audit --audit-level=high

openapi:
	cd api && npm run openapi

build:
	cd api && npm run build

test:
	cd api && npm test

up:
	docker compose up --build

down:
	docker compose down
