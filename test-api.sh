#!/bin/bash
# Szybki test API LMS Mobile

API_URL="${1:-http://localhost/api}"
API_USER="${API_USER:-adam}"
API_PASS="${API_PASS:-slodowy}"

echo "=== Test API LMS Mobile ==="
echo "API URL: $API_URL"
echo ""

# Test 1: Login
echo "1. Test logowania..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${API_USER}\",\"password\":\"${API_PASS}\"}")

if echo "$LOGIN_RESPONSE" | grep -q "token"; then
    TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    echo "✓ Logowanie OK"
    echo "Token: ${TOKEN:0:50}..."
else
    echo "✗ Błąd logowania"
    echo "$LOGIN_RESPONSE"
    exit 1
fi

echo ""

# Test 2: Pobieranie klientów
echo "2. Test pobierania klientów..."
CLIENTS_RESPONSE=$(curl -s "$API_URL/clients?token=$TOKEN")
if echo "$CLIENTS_RESPONSE" | grep -q "id"; then
    echo "✓ Pobieranie klientów OK"
    CLIENT_COUNT=$(echo "$CLIENTS_RESPONSE" | grep -o '"id"' | wc -l)
    echo "Znaleziono klientów: $CLIENT_COUNT"
else
    echo "✗ Błąd pobierania klientów"
    echo "$CLIENTS_RESPONSE"
fi

echo ""

# Test 3: Pobieranie sieci
echo "3. Test pobierania sieci..."
NETWORKS_RESPONSE=$(curl -s "$API_URL/networks?token=$TOKEN")
if echo "$NETWORKS_RESPONSE" | grep -q "id"; then
    echo "✓ Pobieranie sieci OK"
else
    echo "✗ Błąd pobierania sieci"
    echo "$NETWORKS_RESPONSE"
fi

echo ""

# Test 4: Pobieranie zgłoszeń
echo "4. Test pobierania zgłoszeń..."
TICKETS_RESPONSE=$(curl -s "$API_URL/tickets?token=$TOKEN&status=-1")
if echo "$TICKETS_RESPONSE" | grep -q "\"total\"\\|\"id\"\\|\"error\""; then
    echo "✓ Endpoint zgłoszeń odpowiada"
    if echo "$TICKETS_RESPONSE" | grep -q "\"total\""; then
        TICKETS_TOTAL=$(echo "$TICKETS_RESPONSE" | grep -o '"total":[0-9]*' | cut -d':' -f2)
        echo "Liczba zgłoszeń: ${TICKETS_TOTAL:-0}"
    fi
else
    echo "✗ Błąd pobierania zgłoszeń"
    echo "$TICKETS_RESPONSE"
fi

echo ""
echo "=== Test zakończony ==="
