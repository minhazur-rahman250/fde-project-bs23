.PHONY: install browsers lint audit sbom openapi certificate migrate build test up down

install:
	cd api && npm ci
	cd web && npm ci
	cd e2e && npm ci

browsers:
	cd e2e && npm run browsers

lint:
	cd api && npm run lint
	cd web && npm run lint
	cd e2e && npm run lint

audit:
	cd api && npm audit --audit-level=high
	cd web && npm audit --audit-level=high
	cd e2e && npm audit --audit-level=high

openapi:
	cd api && npm run openapi
	cd web && npm run types

build:
	cd api && npm run build
	cd web && npm run build

test:
	cd api && npm test
	cd web && npm test
	cd e2e && npm test

up:
	docker compose up --build

down:
	docker compose down

# The two below are for starting the API without Docker.
certificate:
	docker compose cp db:/tls-cert/server.crt db/server.crt

migrate:
	cd api && npm run migrate

sbom:
	cd api && npm run -s sbom > sbom.json
	cd web && npm run -s sbom > sbom.json
