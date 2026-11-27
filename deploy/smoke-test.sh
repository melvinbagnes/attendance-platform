#!/usr/bin/env bash
# End-to-end check through the web container's reverse proxy. Works against docker compose and kind:
#   BASE_URL=http://localhost:8081 ./deploy/smoke-test.sh
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8081}"
TENANT_A="11111111-1111-1111-1111-111111111111"
TENANT_B="22222222-2222-2222-2222-222222222222"
BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT

step() { printf '\n== %s\n' "$*"; }
fail() { printf 'FAIL: %s\n' "$*" >&2; [ -s "$BODY" ] && cat "$BODY" >&2; exit 1; }

# call METHOD PATH [TOKEN] [JSON_BODY] -> prints the HTTP status, response body is left in $BODY
call() {
    local method="$1" path="$2" token="${3:-}" data="${4:-}"
    local args=(-sS -o "$BODY" -w '%{http_code}' -X "$method" "$BASE_URL$path")

    [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
    [ -n "$data" ] && args+=(-H 'Content-Type: application/json' -d "$data")

    curl "${args[@]}"
}

expect() {
    local label="$1" want="$2" got="$3"

    [[ "$got" =~ ^($want)$ ]] || fail "$label: expected HTTP $want, got $got"
    echo "ok  $label ($got)"
}

step "Waiting for the API behind the proxy"
for _ in $(seq 1 60); do
    code="$(call GET /health || true)"
    [ "$code" = "200" ] && break
    sleep 2
done
expect "GET /health" 200 "$code"

step "Web app is served, with SPA fallback"
expect "GET /" 200 "$(call GET /)"
grep -q '<div id="app">' "$BODY" || fail "index.html does not contain the app root"
expect "GET /report (client-side route)" 200 "$(call GET /report)"

step "Authentication"
expect "GET /api/employees without a token" 401 "$(call GET /api/employees)"

expect "POST /dev/token (tenant A)" 200 "$(call POST /dev/token '' "{\"tenantId\":\"$TENANT_A\",\"userName\":\"smoke\"}")"
TOKEN_A="$(jq -r .accessToken "$BODY")"
expect "POST /dev/token (tenant B)" 200 "$(call POST /dev/token '' "{\"tenantId\":\"$TENANT_B\",\"userName\":\"smoke\"}")"
TOKEN_B="$(jq -r .accessToken "$BODY")"

step "Employee, clock in/out and report flow (tenant A)"
NUMBER="SMOKE-$(date +%s)"
expect "POST /api/employees" 201 "$(call POST /api/employees "$TOKEN_A" "{\"employeeNumber\":\"$NUMBER\",\"fullName\":\"Smoke Test\"}")"
EMPLOYEE_ID="$(jq -r .id "$BODY")"
expect "POST /api/employees (duplicate)" 409 "$(call POST /api/employees "$TOKEN_A" "{\"employeeNumber\":\"$NUMBER\",\"fullName\":\"Smoke Test\"}")"

expect "POST clock-in" '200|201' "$(call POST /api/attendance/clock-in "$TOKEN_A" "{\"employeeId\":\"$EMPLOYEE_ID\"}")"
expect "POST clock-in (already clocked in)" 409 "$(call POST /api/attendance/clock-in "$TOKEN_A" "{\"employeeId\":\"$EMPLOYEE_ID\"}")"
expect "POST clock-out" '200|201' "$(call POST /api/attendance/clock-out "$TOKEN_A" "{\"employeeId\":\"$EMPLOYEE_ID\"}")"

expect "GET /api/attendance" 200 "$(call GET "/api/attendance?employeeId=$EMPLOYEE_ID" "$TOKEN_A")"
[ "$(jq 'length' "$BODY")" -ge 1 ] || fail "expected at least one attendance record"

expect "GET /api/reports/daily" 200 "$(call GET "/api/reports/daily?date=$(date -u +%F)" "$TOKEN_A")"
jq -e --arg id "$EMPLOYEE_ID" '.employees | map(.employeeId) | index($id) != null' "$BODY" >/dev/null \
    || fail "employee missing from the daily report"

step "Tenant isolation (tenant B must not see tenant A's data)"
expect "GET /api/employees/{id} as tenant B" 404 "$(call GET "/api/employees/$EMPLOYEE_ID" "$TOKEN_B")"
expect "GET /api/employees as tenant B" 200 "$(call GET /api/employees "$TOKEN_B")"
jq -e --arg id "$EMPLOYEE_ID" 'map(.id) | index($id) == null' "$BODY" >/dev/null \
    || fail "tenant B can see tenant A's employee"

printf '\nAll smoke checks passed.\n'
