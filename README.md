# attendance-platform

A Vue 3 dashboard for [multitenant-attendance-api](https://github.com/melvinbagnes/multitenant-attendance-api), packaged to run with Docker Compose and Kubernetes and checked end to end in GitHub Actions.

It shows the same API from three angles: a real client (tenant-aware sign-in, clock in/out, daily overtime report), a container build, and a cluster deployment with probes, resource limits and a smoke test that proves tenant isolation through the whole stack.

```
browser ──► nginx (web) ──┬─ /            static Vue app (SPA fallback)
                          ├─ /api/*       ┐
                          ├─ /dev/*       ├─► ASP.NET Core API ──► PostgreSQL
                          └─ /health      ┘
```

nginx serves the app and reverse-proxies the API on the same origin, so the API needs no CORS configuration.

## Features

- **Sign in (demo):** picks a tenant and requests a token from the API's development-only `POST /dev/token`. The token is kept in `sessionStorage`; the tenant is read from its `tenant_id` claim.
- **Clock in / out:** per-employee, with an optional note. The API's rules (one open record per employee) surface as readable errors from its RFC 7807 responses.
- **Employees:** list, create, deactivate, scoped to the signed-in tenant.
- **Daily report:** regular vs overtime hours per employee with a bar per row and totals.
- Expired or rejected tokens (401) sign the user out and return to the login page.

## Run it

### Docker Compose

```bash
docker compose up --build
# open http://localhost:8081
```

The API image is built from its GitHub repository by default. To use a local checkout instead:

```bash
API_CONTEXT=../multitenant-attendance-api docker compose up --build
```

### Local development

```bash
# API on :8080 (see the API repository), then:
cd web
npm install
npm run dev        # http://localhost:5173, proxies /api, /dev and /health to :8080
npm test
```

### Kubernetes (kind)

```bash
docker build -t attendance-api:ci ../multitenant-attendance-api
docker build -t attendance-web:ci ./web
kind create cluster --name attendance
kind load docker-image attendance-api:ci attendance-web:ci --name attendance
kubectl apply -k deploy/k8s
kubectl -n attendance port-forward svc/web 8081:80
```

`deploy/k8s` is a kustomize base: namespace, PostgreSQL StatefulSet with a volume claim, API Deployment (2 replicas, init container that waits for the database, startup/readiness/liveness probes on `/health`), web Deployment (2 replicas, probes on `/healthz`), Services, and resource requests/limits.

### Smoke test

```bash
BASE_URL=http://localhost:8081 ./deploy/smoke-test.sh
```

Goes through the web container's proxy and checks: the app and its SPA fallback are served, unauthenticated requests get 401, the create/clock-in/clock-out/report flow works, duplicate and double clock-in return 409, and **a second tenant cannot read or list the first tenant's employee**. Needs `curl` and `jq`.

## CI

`.github/workflows/ci.yml` runs three jobs on every push and pull request:

1. **web**: Vitest and a production build.
2. **compose**: builds the stack with Docker Compose and runs the smoke test.
3. **kubernetes**: builds both images, creates a kind cluster, applies `deploy/k8s`, waits for rollouts and runs the smoke test through the `web` Service. Pod state and logs are printed on failure.

Both CI jobs that need the API check out `melvinbagnes/multitenant-attendance-api` and build its Dockerfile.

## Scope decisions

- **No cloud deployment and no Terraform/Bicep.** Deliberately left out: the target here is a local/CI cluster. The manifests are plain Kubernetes, so they carry over to a managed cluster, but ingress, TLS, a managed database and image registry would be needed there.
- **Vue 3 + Vuetify 3 + Vite + Pinia, tested with Vitest.** Chosen over Vue 2/Jest because Vue 2 is end-of-life. Vitest's API is Jest-compatible.
- **The demo token endpoint stays on.** The API only maps `/dev/token` in the Development environment, so the Compose and Kubernetes configs run it as `Development`. That is acceptable for a demo and wrong for production, where sign-in would come from an identity provider.
- **Demo secrets are committed** (database password, signing key) and labelled as such. Real deployments would inject them from a secret store.
- **No `package-lock.json` yet.** Run `npm install` once in `web/` and commit the lock file; the Dockerfile and CI then use `npm ci` automatically.
- **Tests cover the logic, not the Vuetify views.** The API client, auth store, route guard, formatting and the bar component are unit-tested; the screens themselves are exercised by the smoke test through the API rather than by component tests.

## Layout

```
web/                 Vue app, nginx template, Dockerfile, Vitest tests
deploy/k8s/          kustomize base
deploy/smoke-test.sh end-to-end checks (Compose and Kubernetes)
docker-compose.yml   db + api + web
```

## License

MIT
