#!/bin/bash
# Debug script for testing LMS API login

API_URL="${1:-http://localhost/api}"
USERNAME="${2:-admin}"
PASSWORD="${3:-admin}"

echo "=== LMS API Login Debug ==="
echo "API URL: $API_URL"
echo "Username: $USERNAME"
echo ""

# Test 1: Check if API endpoint exists
echo "1. Testing API endpoint availability..."
PING_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/login")
if [ "$PING_RESPONSE" == "405" ] || [ "$PING_RESPONSE" == "400" ]; then
    echo "✓ API endpoint is accessible (HTTP $PING_RESPONSE)"
elif [ "$PING_RESPONSE" == "404" ]; then
    echo "✗ API endpoint NOT FOUND (HTTP 404)"
    echo "Check your server configuration!"
    exit 1
else
    echo "⚠ Unexpected response (HTTP $PING_RESPONSE)"
fi

echo ""

# Test 2: Test login with provided credentials
echo "2. Testing login..."
echo "Request:"
echo "  POST $API_URL/login"
echo "  Body: {\"username\":\"$USERNAME\",\"password\":\"***\"}"
echo ""

LOGIN_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_URL/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"password\":\"$PASSWORD\"}")

HTTP_CODE=$(echo "$LOGIN_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
RESPONSE_BODY=$(echo "$LOGIN_RESPONSE" | sed '/HTTP_CODE:/d')

echo "Response (HTTP $HTTP_CODE):"
echo "$RESPONSE_BODY" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE_BODY"
echo ""

if [ "$HTTP_CODE" == "200" ]; then
    echo "✓ LOGIN SUCCESSFUL!"
    
    TOKEN=$(echo "$RESPONSE_BODY" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    if [ -n "$TOKEN" ]; then
        echo "Token (first 50 chars): ${TOKEN:0:50}..."
        echo ""
        
        # Test 3: Use token to fetch clients
        echo "3. Testing token with /clients endpoint..."
        CLIENTS_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" "$API_URL/clients?token=$TOKEN")
        CLIENTS_HTTP_CODE=$(echo "$CLIENTS_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
        CLIENTS_BODY=$(echo "$CLIENTS_RESPONSE" | sed '/HTTP_CODE:/d')
        
        if [ "$CLIENTS_HTTP_CODE" == "200" ]; then
            echo "✓ Token works! Successfully fetched clients."
            CLIENT_COUNT=$(echo "$CLIENTS_BODY" | grep -o '"id"' | wc -l)
            echo "Found $CLIENT_COUNT clients in database."
        else
            echo "✗ Token test failed (HTTP $CLIENTS_HTTP_CODE)"
            echo "$CLIENTS_BODY"
        fi
    fi
elif [ "$HTTP_CODE" == "401" ]; then
    echo "✗ LOGIN FAILED - Unauthorized"
    echo ""
    echo "Possible reasons:"
    echo "  1. Wrong username or password"
    echo "  2. User account is disabled"
    echo "  3. User is deleted"
    echo "  4. IP address restrictions"
    echo ""
    echo "Debug steps:"
    echo "  1. Check if user exists:"
    echo "     mysql> SELECT id, login, name, access, deleted FROM users WHERE login='$USERNAME';"
    echo ""
    echo "  2. Test login from command line:"
    echo "     php /var/www/html/lms/lms/api/test_login.php $USERNAME $PASSWORD"
elif [ "$HTTP_CODE" == "400" ]; then
    echo "✗ BAD REQUEST"
    echo "Check if username and password are provided correctly"
else
    echo "✗ UNEXPECTED ERROR"
fi

echo ""
echo "=== Debug completed ==="

