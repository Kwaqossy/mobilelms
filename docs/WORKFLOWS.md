# 🔄 Przepływy Pracy (Workflows)

## 🎯 Zasada 3 Kroków

**Każda funkcjonalność przechodzi przez 3 etapy:**

1. **Planowanie** 📋 - Co robimy i dlaczego
2. **Implementacja** 🔨 - Kod zgodny ze standardami
3. **Weryfikacja** ✅ - Testy i code review

---

## 📋 Krok 1: Planowanie

### Co robimy?

Przed rozpoczęciem implementacji:

1. **Zdefiniuj wymagania**
   - Co dokładnie ma działać?
   - Jakie są edge cases?
   - Jakie są ograniczenia?

2. **Sprawdź istniejący kod**
   - Czy jest podobna funkcjonalność?
   - Jakie manager classes możemy użyć?
   - Jakie endpointy już istnieją?

3. **Zaprojektuj API (jeśli potrzebne)**
   - Jaki endpoint? (`/api/...`)
   - Jaka metoda? (GET, POST, PATCH, DELETE)
   - Jaki format request/response?

4. **Zaprojektuj UI (jeśli potrzebne)**
   - Jaki komponent?
   - Jakie są stany? (loading, error, success)
   - Jakie są interakcje?

### Przykład: Dodanie funkcji "Edycja adresu klienta"

```
📋 PLANOWANIE:

1. Wymagania:
   - Technik może edytować adres klienta w terenie
   - Walidacja: kod pocztowy, miasto wymagane
   - GPS: opcjonalne pobranie współrzędnych

2. Istniejący kod:
   - ✅ LMSCustomerManager::CustomerUpdate() - istnieje
   - ✅ Endpoint /api/clients/{id} - istnieje (GET)
   - ❌ Endpoint PATCH /api/clients/{id} - brak

3. API Design:
   PATCH /api/clients/{id}
   Request: { address: { street, house, zip, city, lat, lon } }
   Response: { success: true, id: 123 }

4. UI Design:
   - Komponent: ClientDetail.tsx (rozbudowa)
   - Przycisk "Edytuj adres" → Modal z formularzem
   - Przycisk "Pobierz GPS" → navigator.geolocation
```

---

## 🔨 Krok 2: Implementacja

### Backend (PHP)

#### 1. **Dodaj handler w `index.php`**

```php
// lms/api/index.php

// Routing
case '/clients':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        handle_get_clients();
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        handle_create_client();
    }
    break;

case '/clients/{id}':
    $client_id = (int)$matches[1];
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        handle_get_client_details($client_id);
    } elseif ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
        handle_update_client($client_id); // ← NOWY
    }
    break;
```

#### 2. **Zaimplementuj handler**

```php
function handle_update_client($client_id) {
    global $DB, $auth, $SYSLOG, $LMS;
    
    try {
        // Inicjalizacja (jeśli nie było wcześniej)
        if (!isset($DB)) {
            $DB = LMSDB::getInstance();
            $session = new Session($DB);
            $auth = new Auth($DB, $session);
            $SYSLOG = new SYSLOG($DB);
            $LMS = new LMS($DB, $auth, $SYSLOG);
        }
        
        // Pobierz input
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Walidacja
        if (empty($input['address'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Address is required']);
            return;
        }
        
        // Użyj managera LMS
        $customerManager = new LMSCustomerManager($DB, $auth, $SYSLOG);
        $customerManager->CustomerUpdate($client_id, [
            'address' => $input['address']
        ]);
        
        // Sukces
        http_response_code(200);
        echo json_encode(['success' => true, 'id' => $client_id]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
    }
}
```

#### 3. **Test przez curl**

```bash
# Test endpointu
# Backend API jest na: https://lms.kobas.pl/api
curl -X PATCH https://lms.kobas.pl/api/clients/123 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"address":{"street":"Testowa","house":"1","zip":"00-000","city":"Warszawa"}}'
```

---

### Frontend (React/TypeScript)

#### 1. **Dodaj funkcję w `services/api.ts`**

```tsx
// webapp/lms-frontend/src/services/api.ts

export const api = {
  // ... istniejące funkcje
  
  updateClient: async (id: number | string, data: any) => {
    const res = await fetch(`${API_URL}/clients/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update client');
    }
    return res.json();
  },
};
```

#### 2. **Rozbuduj komponent**

```tsx
// webapp/lms-frontend/src/components/ClientDetail.tsx

const ClientDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [client, setClient] = useState<Client | null>(null);
  const [editing, setEditing] = useState(false);
  
  const handleUpdateAddress = async (addressData: Address) => {
    try {
      await api.updateClient(id!, { address: addressData });
      // Odśwież dane
      const updated = await api.getClient(id!);
      setClient(updated);
      setEditing(false);
    } catch (err) {
      alert('Błąd: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };
  
  return (
    <div className="container">
      {/* ... istniejący kod */}
      <Button onClick={() => setEditing(true)}>Edytuj adres</Button>
      {editing && (
        <AddressEditForm
          address={client.address}
          onSubmit={handleUpdateAddress}
          onCancel={() => setEditing(false)}
        />
      )}
    </div>
  );
};
```

#### 3. **Test w przeglądarce**

- Otwórz DevTools (F12)
- Sprawdź Network tab
- Kliknij "Edytuj adres"
- Wypełnij formularz i wyślij
- Sprawdź odpowiedź API

---

## ✅ Krok 3: Weryfikacja

### Checklist Weryfikacji

#### Backend

- [ ] **Endpoint działa** - Test przez curl
- [ ] **Walidacja działa** - Test z nieprawidłowymi danymi
- [ ] **Błędy są obsłużone** - Test z wyjątkami (np. nieistniejący klient)
- [ ] **JWT działa** - Test bez tokena (powinien zwrócić 401)
- [ ] **Logi są zapisywane** - Sprawdź SYSLOG w bazie

#### Frontend

- [ ] **Komponent renderuje się** - Brak błędów w konsoli
- [ ] **Loading state działa** - Spinner podczas ładowania
- [ ] **Error state działa** - Wyświetla błąd przy niepowodzeniu
- [ ] **Success state działa** - Pokazuje sukces po zapisaniu
- [ ] **TypeScript kompiluje** - `npm run build` bez błędów
- [ ] **Design system** - Używa Button, Card, etc.

#### Integracja

- [ ] **End-to-end test** - Pełny przepływ: kliknięcie → formularz → zapis → odświeżenie
- [ ] **Edge cases** - Co jeśli API zwróci błąd? Co jeśli brak internetu?
- [ ] **Mobile** - Test na telefonie (DevTools → Device Toolbar)

---

## 🔄 Przykład Pełnego Przepływu

### Zadanie: "Dodaj możliwość zmiany statusu węzła"

#### 📋 Krok 1: Planowanie

```
Wymagania:
- Technik może zmienić status węzła (aktywny/nieaktywny)
- Status jest widoczny w liście węzłów

Istniejący kod:
- ✅ LMSNodeManager::NodeUpdate() - istnieje
- ✅ Endpoint PATCH /api/nodes/{id} - istnieje (edycja MAC/IP)
- ❌ Brak pola "status" w update

API Design:
PATCH /api/nodes/{id}
Request: { status: 1 }  // 1 = aktywny, 0 = nieaktywny
Response: { success: true }

UI Design:
- NodeDetail.tsx: Select z opcjami statusu
- NodeList.tsx: Badge z kolorem statusu
```

#### 🔨 Krok 2: Implementacja

**Backend:**
```php
// lms/api/index.php - handle_update_node()
// Dodaj obsługę statusu
if (isset($input['status'])) {
    $nodeManager->NodeUpdate($node_id, ['status' => (int)$input['status']]);
}
```

**Frontend:**
```tsx
// services/api.ts
updateNode: async (id, data) => {
  // Już istnieje, wystarczy dodać status do data
}

// components/nodes/NodeDetail.tsx
<select value={node.status} onChange={(e) => handleStatusChange(e.target.value)}>
  <option value={1}>Aktywny</option>
  <option value={0}>Nieaktywny</option>
</select>
```

#### ✅ Krok 3: Weryfikacja

- [x] Test curl: `PATCH /api/nodes/123 {"status":0}`
- [x] Test w przeglądarce: Zmiana statusu działa
- [x] Badge w liście pokazuje poprawny kolor
- [x] TypeScript kompiluje bez błędów

---

## 🚀 Workflow dla Nowych Funkcji

### 1. **Feature Request**

```
Użytkownik: "Chcę móc dodawać notatki do zgłoszeń"
```

### 2. **Analiza**

- Sprawdź czy istnieje tabela `rt_ticket_notes` lub podobna
- Sprawdź czy `LMSHelpdeskManager` ma metodę do dodawania notatek
- Zaprojektuj endpoint: `POST /api/tickets/{id}/notes`

### 3. **Implementacja (3 kroki)**

- **Planowanie:** Endpoint, komponent, UI
- **Implementacja:** Backend → Frontend → Integracja
- **Weryfikacja:** Testy, code review

### 4. **Deployment**

- Build frontend: `npm run build`
- Test na staging (jeśli dostępny)
- Deploy na produkcję

---

## 📝 Template dla Nowej Funkcjonalności

```markdown
## [Nazwa Funkcjonalności]

### 📋 Planowanie
- **Wymagania:** ...
- **Istniejący kod:** ...
- **API Design:** ...
- **UI Design:** ...

### 🔨 Implementacja
- [ ] Backend endpoint
- [ ] Frontend komponent
- [ ] Integracja

### ✅ Weryfikacja
- [ ] Test curl
- [ ] Test w przeglądarce
- [ ] TypeScript kompiluje
- [ ] Design system
```

---

**Ostatnia aktualizacja:** 2025-01-27

