# 📝 Standardy Kodowania

## 🎯 Filozofia

**Kod ma być czytelny, utrzymywalny i zgodny z istniejącym systemem LMS.**

---

## 🔴 CZEGO UNIKAĆ (Anti-patterns)

### ❌ Backend (PHP)

#### 1. **NIE modyfikuj bezpośrednio bazy danych**
```php
// ❌ ZŁE
$DB->Execute("INSERT INTO customers ...");

// ✅ DOBRE
$customerManager = new LMSCustomerManager($DB, $auth, $SYSLOG);
$customerManager->CustomerAdd($data);
```

#### 2. **NIE używaj globalnych zmiennych bez inicjalizacji**
```php
// ❌ ZŁE
function handle_get_clients() {
    global $DB; // Może być null!
    $DB->GetAll(...);
}

// ✅ DOBRE
function handle_get_clients() {
    $DB = LMSDB::getInstance();
    // Sprawdź czy $DB nie jest null
    if (!$DB) {
        throw new Exception("Database not initialized");
    }
}
```

#### 3. **NIE zwracaj błędów jako HTML**
```php
// ❌ ZŁE
echo "Error: " . $error;
exit;

// ✅ DOBRE
http_response_code(500);
header('Content-Type: application/json');
echo json_encode(['error' => $error->getMessage()]);
exit;
```

#### 4. **NIE hardcoduj wartości konfiguracyjnych**
```php
// ❌ ZŁE
$jwt_secret = 'hardcoded_secret';

// ✅ DOBRE
$jwt_secret = getenv('JWT_SECRET') ?: ConfigHelper::getConfig('api.jwt_secret');
```

#### 5. **NIE używaj `extract()` lub `eval()`**
```php
// ❌ ZŁE - NIGDY!
extract($_POST);
eval($code);
```

---

### ❌ Frontend (React/TypeScript)

#### 1. **NIE mutuj state bezpośrednio**
```tsx
// ❌ ZŁE
const [items, setItems] = useState([]);
items.push(newItem); // Mutacja!

// ✅ DOBRE
setItems([...items, newItem]);
```

#### 2. **NIE używaj `any` bez potrzeby**
```tsx
// ❌ ZŁE
const handleSubmit = (data: any) => { ... }

// ✅ DOBRE
interface ClientData {
  name: string;
  lastname: string;
}
const handleSubmit = (data: ClientData) => { ... }
```

#### 3. **NIE zapominaj o cleanup w useEffect**
```tsx
// ❌ ZŁE
useEffect(() => {
  const interval = setInterval(() => {
    fetchData();
  }, 1000);
  // Brak cleanup!
}, []);

// ✅ DOBRE
useEffect(() => {
  const interval = setInterval(() => {
    fetchData();
  }, 1000);
  return () => clearInterval(interval); // Cleanup!
}, []);
```

#### 4. **NIE używaj inline styles dla wartości z design system**
```tsx
// ❌ ZŁE
<div style={{ color: '#2196f3', padding: '16px' }}>

// ✅ DOBRE
<div className="text-primary p-4">
// lub
<div style={{ color: 'var(--color-primary-500)', padding: 'var(--spacing-4)' }}>
```

#### 5. **NIE duplikuj logiki API**
```tsx
// ❌ ZŁE - w każdym komponencie
const fetchClients = async () => {
  const res = await fetch('/api/clients', {
    headers: { Authorization: `Bearer ${token}` }
  });
  // ...
};

// ✅ DOBRE - w services/api.ts
export const api = {
  getClients: async () => { ... }
};
```

---

## ✅ CZEGO SIĘ TRZYMAĆ (Best Practices)

### ✅ Backend (PHP)

#### 1. **Używaj istniejących Manager classes**
```php
// ✅ DOBRE
$customerManager = new LMSCustomerManager($DB, $auth, $SYSLOG);
$nodeManager = new LMSNodeManager($DB, $auth, $SYSLOG);
$helpdeskManager = new LMSHelpdeskManager($DB, $auth, $SYSLOG);
```

#### 2. **Obsługuj błędy przez try-catch**
```php
// ✅ DOBRE
try {
    $result = $customerManager->CustomerAdd($data);
    http_response_code(201);
    echo json_encode(['id' => $result, 'success' => true]);
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}
```

#### 3. **Waliduj input przed użyciem**
```php
// ✅ DOBRE
function handle_create_client() {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (empty($input['name'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Name is required']);
        return;
    }
    
    // Kontynuuj...
}
```

#### 4. **Używaj prepared statements (przez LMS DB wrapper)**
```php
// ✅ DOBRE - LMS automatycznie używa prepared statements
$clients = $DB->GetAll("SELECT * FROM customers WHERE deleted = ?", [0]);
```

#### 5. **Zwracaj spójne odpowiedzi JSON**
```php
// ✅ DOBRE
// Sukces
http_response_code(200);
echo json_encode(['data' => $result]);

// Błąd
http_response_code(400);
echo json_encode(['error' => 'Validation failed']);
```

---

### ✅ Frontend (React/TypeScript)

#### 1. **Używaj TypeScript interfaces**
```tsx
// ✅ DOBRE
interface Client {
  id: number;
  name: string;
  lastname: string;
  status: number;
}

const ClientCard: React.FC<{ client: Client }> = ({ client }) => {
  return <div>{client.name}</div>;
};
```

#### 2. **Komponenty funkcjonalne z hooks**
```tsx
// ✅ DOBRE
const Dashboard: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    loadClients();
  }, []);
  
  return <div>...</div>;
};
```

#### 3. **Obsługa błędów i loading states**
```tsx
// ✅ DOBRE
const [error, setError] = useState<string | null>(null);
const [loading, setLoading] = useState(true);

try {
  const data = await api.getClients();
  setClients(data);
} catch (err) {
  setError(err instanceof Error ? err.message : 'Unknown error');
} finally {
  setLoading(false);
}

if (loading) return <Spinner />;
if (error) return <Alert type="error">{error}</Alert>;
```

#### 4. **Używaj design system components**
```tsx
// ✅ DOBRE
import { Button, Card, Badge } from './components/ui';

<Card>
  <CardBody>
    <h3>{client.name}</h3>
    <Badge variant="success">Active</Badge>
    <Button variant="primary" onClick={handleClick}>
      Szczegóły
    </Button>
  </CardBody>
</Card>
```

#### 5. **Centralizacja wywołań API**
```tsx
// ✅ DOBRE - services/api.ts
export const api = {
  getClients: async (): Promise<Client[]> => {
    const res = await fetch(`${API_URL}/clients`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch clients');
    return res.json();
  }
};

// W komponencie
const clients = await api.getClients();
```

---

## 📐 Konwencje Nazewnictwa

### Backend (PHP)

```php
// Funkcje: snake_case
function handle_get_clients() { ... }
function handle_create_client() { ... }

// Zmienne: camelCase (zgodnie z LMS)
$customerManager = new LMSCustomerManager(...);
$clientId = $_GET['id'];

// Klasy: PascalCase (zgodnie z LMS)
class LMSCustomerManager { ... }
```

### Frontend (TypeScript/React)

```tsx
// Komponenty: PascalCase
const ClientDetail: React.FC = () => { ... };
const TicketList: React.FC = () => { ... };

// Funkcje/zmienne: camelCase
const handleSubmit = () => { ... };
const [clients, setClients] = useState([]);

// Interfaces/Types: PascalCase
interface ClientData { ... }
type TicketStatus = 'new' | 'open' | 'resolved';

// Pliki: PascalCase dla komponentów
ClientDetail.tsx
TicketList.tsx

// Hooks: camelCase z prefiksem "use"
const useApi = () => { ... };
```

---

## 📁 Struktura Plików

### Backend

```
lms/api/
└── index.php          # Główny router + handlers

lms/lib/LMSManagers/
├── LMSCustomerManager.php
├── LMSNodeManager.php
└── LMSHelpdeskManager.php
```

### Frontend

```
src/
├── components/
│   ├── layout/        # AppShell, BottomNav
│   ├── clients/       # ClientDetail, ClientAddWizard
│   ├── tickets/       # TicketList, TicketDetail
│   ├── nodes/         # NodeList, NodeDetail
│   ├── maps/          # MapView
│   ├── scanner/       # BarcodeScanner
│   └── ui/            # Button, Card, Badge (design system)
├── services/
│   └── api.ts         # Centralizacja wywołań API
├── hooks/             # Custom hooks (przyszłość)
└── App.tsx            # Routing
```

---

## 🧹 Formatowanie Kodu

### PHP

- **Indentacja:** 4 spacje (NIE tabs)
- **Nawiasy:** PSR-12 style
- **Długość linii:** Max 120 znaków

```php
// ✅ DOBRE
function handle_get_clients() {
    $DB = LMSDB::getInstance();
    $search = $_GET['search'] ?? '';
    
    try {
        $clients = $DB->GetAll(
            "SELECT * FROM customers WHERE deleted = ?",
            [0]
        );
        return json_encode($clients);
    } catch (Exception $e) {
        http_response_code(500);
        return json_encode(['error' => $e->getMessage()]);
    }
}
```

### TypeScript/React

- **Indentacja:** 2 spacje
- **Cudzysłowy:** Pojedyncze dla JSX, podwójne dla stringów
- **Semicolons:** Tak (zgodnie z ESLint)
- **Selecty:** Używaj klasy `.form-select` dla spójnego wyglądu i tła

```tsx
// ✅ DOBRE
const Dashboard: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);

  useEffect(() => {
    loadClients();
  }, []);

  return (
    <div className="container">
      <h1>Klienci</h1>
      {clients.map((client) => (
        <ClientCard key={client.id} client={client} />
      ))}
    </div>
  );
};
```

---

## 🧪 Testowanie

### Backend

```php
// Test endpointów przez curl
curl -X POST https://lms.kobas.pl/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test"}'
```

### Frontend

```tsx
// Test komponentów (przyszłość - React Testing Library)
import { render, screen } from '@testing-library/react';
import Dashboard from './Dashboard';

test('renders client list', () => {
  render(<Dashboard />);
  expect(screen.getByText('Klienci')).toBeInTheDocument();
});
```

---

## 📚 Dokumentacja w Kodzie

### PHP DocBlocks

```php
/**
 * Pobiera listę klientów z opcjonalnym wyszukiwaniem
 *
 * @param string $search_query Wyszukiwana fraza
 * @param int $page Numer strony (domyślnie 1)
 * @param int $limit Liczba wyników na stronę (domyślnie 20)
 * @return array Lista klientów
 * @throws Exception W przypadku błędu bazy danych
 */
function handle_get_clients() {
    // ...
}
```

### TypeScript JSDoc

```tsx
/**
 * Komponent wyświetlający listę klientów z możliwością wyszukiwania
 *
 * @param {Object} props - Właściwości komponentu
 * @param {Function} props.onClientClick - Callback wywoływany po kliknięciu klienta
 */
const ClientList: React.FC<{ onClientClick?: (id: number) => void }> = ({
  onClientClick
}) => {
  // ...
};
```

---

## 🔍 Code Review Checklist

Przed commitem sprawdź:

- [ ] Kod kompiluje się bez błędów
- [ ] Używasz managerów LMS zamiast bezpośrednich zapytań SQL
- [ ] Wszystkie błędy są obsłużone (try-catch)
- [ ] TypeScript nie ma błędów (`npm run build`)
- [ ] Komponenty używają design system
- [ ] Brak hardcoded wartości (użyj config/env)
- [ ] Komentarze dla złożonej logiki
- [ ] Spójne nazewnictwo

---

**Ostatnia aktualizacja:** 2025-01-27
