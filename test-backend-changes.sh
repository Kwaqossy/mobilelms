#!/bin/bash
# Test zmian w backendzie - wysokie priorytety

API_URL="https://lms.kobas.pl/api"
USERNAME="${1:-admin}"
PASSWORD="${2:-admin}"

echo "=== Test zmian w backendzie ==="
echo "API URL: $API_URL"
echo "Username: $USERNAME"
echo ""

# Test 1: Login
echo "1. Test logowania..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"password\":\"$PASSWORD\"}")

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

# Test 2: Dashboard stats
echo "2. Test dashboard/stats..."
DASHBOARD_RESPONSE=$(curl -s -X GET "$API_URL/dashboard/stats" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

if echo "$DASHBOARD_RESPONSE" | grep -q "tickets\|error"; then
    if echo "$DASHBOARD_RESPONSE" | grep -q "error"; then
        echo "✗ Błąd dashboard stats"
        echo "$DASHBOARD_RESPONSE"
    else
        echo "✓ Dashboard stats OK"
        echo "$DASHBOARD_RESPONSE" | jq '.' 2>/dev/null || echo "$DASHBOARD_RESPONSE"
    fi
else
    echo "✗ Nieoczekiwana odpowiedź"
    echo "$DASHBOARD_RESPONSE"
fi

echo ""

# Test 3: GUS Search (test z przykładowym NIP - może nie znaleźć, ale sprawdzamy czy endpoint działa)
echo "3. Test GUS search (type=ten)..."
GUS_RESPONSE=$(curl -s -X GET "$API_URL/gus/search?type=ten&query=1234567890" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

if echo "$GUS_RESPONSE" | grep -q "success\|error\|warning"; then
    if echo "$GUS_RESPONSE" | grep -q '"error"'; then
        ERROR_MSG=$(echo "$GUS_RESPONSE" | grep -o '"error":"[^"]*' | cut -d'"' -f4)
        if echo "$ERROR_MSG" | grep -q "Bad REGON API user key"; then
            echo "⚠ GUS API nie jest skonfigurowane (brak klucza w lms.ini)"
            echo "To jest OK - endpoint działa, ale wymaga konfiguracji"
        else
            echo "✗ Błąd GUS search"
            echo "$GUS_RESPONSE"
        fi
    elif echo "$GUS_RESPONSE" | grep -q '"warning"'; then
        echo "✓ GUS search działa (brak danych dla testowego NIP - to OK)"
        echo "$GUS_RESPONSE" | jq '.' 2>/dev/null || echo "$GUS_RESPONSE"
    else
        echo "✓ GUS search OK"
        echo "$GUS_RESPONSE" | jq '.' 2>/dev/null || echo "$GUS_RESPONSE"
    fi
else
    echo "✗ Nieoczekiwana odpowiedź"
    echo "$GUS_RESPONSE"
fi

echo ""

# Test 4: POST /clients - walidacja (powinien zwrócić błąd walidacji)
echo "4. Test POST /clients - walidacja (brak lastname)..."
CLIENT_INVALID=$(curl -s -X POST "$API_URL/clients" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","type":0}')

if echo "$CLIENT_INVALID" | grep -q "error"; then
    ERROR_MSG=$(echo "$CLIENT_INVALID" | grep -o '"error":"[^"]*' | cut -d'"' -f4)
    if echo "$ERROR_MSG" | grep -q "Lastname"; then
        echo "✓ Walidacja działa - zwrócono błąd dla brakującego lastname"
        echo "$CLIENT_INVALID" | jq '.' 2>/dev/null || echo "$CLIENT_INVALID"
    else
        echo "⚠ Walidacja zwróciła błąd, ale inny niż oczekiwany"
        echo "$CLIENT_INVALID"
    fi
else
    echo "✗ Walidacja nie działa - powinien być błąd"
    echo "$CLIENT_INVALID"
fi

echo ""

# Test 5: POST /clients - pełny format (tylko jeśli mamy dane testowe)
echo "5. Test POST /clients - pełny format (tylko struktura)..."
CLIENT_FULL=$(curl -s -X POST "$API_URL/clients" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jan",
    "lastname": "Testowy",
    "type": 0,
    "status": 3,
    "addresses": [{
      "location_address_type": 1,
      "location_street_name": "ul. Testowa",
      "location_house": "1",
      "location_zip": "00-000",
      "location_city_name": "Warszawa",
      "location_country_id": 1
    }],
    "contacts": [
      {"type": 4, "contact": "+48123456789", "name": "Telefon"},
      {"type": 8, "contact": "test@example.com", "name": "Email"}
    ]
  }')

if echo "$CLIENT_FULL" | grep -q "id\|error"; then
    if echo "$CLIENT_FULL" | grep -q '"id"'; then
        CLIENT_ID=$(echo "$CLIENT_FULL" | grep -o '"id":[0-9]*' | cut -d':' -f2)
        echo "✓ Klient utworzony pomyślnie (ID: $CLIENT_ID)"
        echo "$CLIENT_FULL" | jq '.' 2>/dev/null || echo "$CLIENT_FULL"
    else
        echo "✗ Błąd tworzenia klienta"
        echo "$CLIENT_FULL"
    fi
else
    echo "✗ Nieoczekiwana odpowiedź"
    echo "$CLIENT_FULL"
fi

echo ""

# Test 6: Sprawdzenie czy JWT secret key jest z konfiguracji
echo "6. Sprawdzanie konfiguracji JWT..."
if [ -f "/etc/lms/lms.ini" ]; then
    if grep -q "jwt_secret_key" /etc/lms/lms.ini; then
        echo "✓ JWT secret key jest w konfiguracji"
        grep "jwt_secret_key" /etc/lms/lms.ini | head -1 | sed 's/=.*/=***HIDDEN***/'
    else
        echo "⚠ JWT secret key nie jest w konfiguracji - używany domyślny (ostrzeżenie w logach)"
    fi
else
    echo "⚠ Plik /etc/lms/lms.ini nie istnieje"
fi

echo ""
echo "=== Test zakończony ==="




