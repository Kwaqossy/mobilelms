# 💰 Moduł Zobowiązań Klienta (Assignments)

## 📋 Przegląd

Moduł zobowiązań umożliwia zarządzanie usługami i pakietami przypisanymi do klientów w aplikacji mobilnej PWA. Przy podpisaniu umowy pracownik terenowy może szybko dodać zobowiązanie oparte na taryfie.

## 🎯 Koncepcja

### Taryfa vs Zobowiązanie

- **Taryfa** (`tariffs`) = szablon/pakiet usług
  - Przykład: "Internet Lite 128/64 kbps za 30 PLN"
  - Definiuje: nazwę, czę bazową, prędkości, parametry techniczne
  - Może być używana wielokrotnie dla różnych klientów

- **Zobowiązanie** (`assignments`) = konkretna usługa przypisana klientowi
  - Opiera się na taryfie (lub może być "bez taryfy")
  - Pozwala na dostosowanie: ceny, okresu rozliczeniowego, dat
  - Łączy się z węzłami sieciowymi klienta

### Typowy przepływ pracy

1. **Dodanie węzła** - pracownik zakłada węzeł sieciowy (node) klienta
2. **Wybór taryfy** - wybiera odpowiednią taryfę z listy (np. "Internet Standard")
3. **Dodanie zobowiązania** - tworzy zobowiązanie oparte na taryfie
4. **Powiązanie** - system automatycznie powiązuje zobowiązanie z węzłem
5. **Fakturowanie** - system generuje faktury zgodnie z okresem rozliczeniowym

## ✅ Co zostało zaimplementowane

### Backend API (PHP)

Lokalizacja: `lms/api/index.php`

#### Endpointy

1. **GET /v1/tariffs** - Lista dostępnych taryf
   - Filtrowanie po typie usługi
   - Zwraca ceny, prędkości, parametry
   - Zobacz: [API.md](./API.md#lista-taryf)

2. **GET /v1/customers/{id}/assignments** - Zobowiązania klienta
   - Lista wszystkich zobowiązań
   - Informacje o taryfach, cenach, węzłach
   - Zobacz: [API.md](./API.md#lista-zobowiązań-klienta)

3. **POST /v1/customers/{id}/assignments** - Dodanie zobowiązania
   - Walidacja taryfy i klienta
   - Obsługa nadpisanej ceny
   - Powiązania z węzłami
   - Zobacz: [API.md](./API.md#dodawanie-zobowiązania)

#### Handler Functions

- `handle_get_tariffs()` - pobiera taryfy przez `$LMS->GetTariffs()`
- `handle_get_customer_assignments()` - pobiera zobowiązania przez `$LMS->GetCustomerAssignments()`
- `handle_create_customer_assignment()` - dodaje zobowiązanie przez `$LMS->AddAssignment()`

**Zgodność ze standardami:**
- ✅ Używa LMS Manager classes
- ✅ Try-catch dla obsługi błędów
- ✅ Walidacja input
- ✅ Transakcje DB (`BeginTrans/CommitTrans`)
- ✅ Spójne odpowiedzi JSON

### Testy

Wszystkie endpointy przetestowane za pomocą curl:

```bash
# Test 1: Pobieranie taryf
curl -X GET "https://lms.kobas.pl/api/v1/tariffs" \
  -H "Authorization: Bearer <TOKEN>"
# ✅ Zwraca listę taryf

# Test 2: Zobowiązania klienta
curl -X GET "https://lms.kobas.pl/api/v1/customers/1/assignments" \
  -H "Authorization: Bearer <TOKEN>"
# ✅ Zwraca zobowiązania

# Test 3: Dodanie zobowiązania
curl -X POST "https://lms.kobas.pl/api/v1/customers/1/assignments" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"tariffid": 1, "period": 3, "taxid": 1}'
# ✅ Tworzy zobowiązanie
```

## ⏳ Co pozostało do zrobienia

### Frontend (React/TypeScript)

Lokalizacja docelowa: `webapp/lms-frontend/src/`

#### 1. API Service Layer

**Plik:** `src/services/api.ts`

Dodać metody do istniejącego obiektu `api`:

```typescript
// Taryfy i zobowiązania
getTariffs: async (type?: number): Promise<Tariff[]>
getCustomerAssignments: async (customerId: number): Promise<Assignment[]>
createAssignment: async (customerId: number, data: CreateAssignmentData): Promise<{ assignment_id: number }>
```

#### 2. Komponenty UI

**a) AssignmentList.tsx** - `src/components/clients/AssignmentList.tsx`

Wyświetla listę zobowiązań klienta:
- Badge z typem usługi (Internet/TV/Telefonia)
- Prędkości dla taryf internetowych (konwersja kbps → Mbps)
- Cena z okresem rozliczeniowym
- Status (aktywne/zawieszone)
- Data rozpoczęcia i zakończenia
- Lista powiązanych węzłów

**Props:**
```typescript
interface AssignmentListProps {
  customerId: number;
  onRefresh?: () => void;
}
```

**UI zgodnie z design system:**
- Używać `Card`, `Badge`, `Button` z `src/components/ui/`
- Responsywny layout dla urządzeń mobilnych
- Loading states i error handling

---

**b) AssignmentAddModal.tsx** - `src/components/clients/AssignmentAddModal.tsx`

Modal dodawania zobowiązania:

**Sekcja 1: Wybór taryfy**
- Select z listą taryf (pobrane z `GET /v1/tariffs`)
- Wyświetlenie: nazwa, cena, prędkości
- Filtr po typie usługi (tabs: wszystkie/Internet/TV/Telefonia)
- Opcja: "Zobowiązanie bez taryfy"

**Sekcja 2: Parametry**
- Data rozpoczęcia (datepicker, default: dzisiaj)
- Data zakończenia (opcjonalnie)
- Okres rozliczeniowy (select: miesięcznie/kwartalnie/rocznie)
- Dzień wystawienia faktury (select: 1-31, 0 = ostatni dzień)
- Cena (prefill z taryfy, możliwość edycji)
- Typ ceny (radio: brutto/netto)
- Stawka VAT (select z `/v1/taxes`)
- Notatka (textarea)

**Props:**
```typescript
interface AssignmentAddModalProps {
  customerId: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (assignmentId: number) => void;
}
```

**Walidacja:**
- React Hook Form + Yup/Zod
- Wymagane: taryfa (lub checkbox "bez taryfy"), stawka VAT
- Opcjonalne: reszta pól

**UI:**
- Mobilny design (full-screen modal na małych ekranach)
- Czytelne labele i helpteksty
- Toast notifications dla sukcesu/błędów

---

**c) Integracja z CustomerDetails.tsx** - `src/components/ClientDetail.tsx`

Dodać sekcję "Zobowiązania" w karcie klienta:

**Lokalizacja:** Po sekcji z węzłami

```tsx
<section className="mt-4">
  <div className="d-flex justify-content-between align-items-center mb-3">
    <h3>Zobowiązania</h3>
    <Button
      variant="primary"
      size="sm"
      onClick={() => setShowAssignmentModal(true)}
    >
      <Plus size={16} className="me-1" />
      Dodaj zobowiązanie
    </Button>
  </div>
  
  <AssignmentList 
    customerId={customer.id} 
    onRefresh={handleAssignmentAdded}
  />
</section>

{showAssignmentModal && (
  <AssignmentAddModal
    customerId={customer.id}
    isOpen={showAssignmentModal}
    onClose={() => setShowAssignmentModal(false)}
    onSuccess={handleAssignmentAdded}
  />
)}
```

#### 3. TypeScript Interfaces

**Plik:** `src/types/assignments.ts` (nowy plik)

```typescript
export interface Tariff {
  id: number;
  name: string;
  description: string;
  value: number;
  gross_value: number;
  netvalue: number | null;
  netflag: number;
  currency: string;
  downrate: number;
  uprate: number;
  downceil: number;
  upceil: number;
  period: number | null;
  type: number;
  valid: boolean;
  taxid: number;
  taxvalue: number;
}

export interface Assignment {
  id: number;
  tariffid: number | null;
  tariff_name: string;
  tariff_type: number | null;
  downrate: number;
  uprate: number;
  value: number;
  gross_value: number;
  currency: string;
  period: number;
  period_name: string;
  at: number;
  datefrom: number;
  dateto: number;
  suspended: boolean;
  invoice: number;
  settlement: number;
  note: string;
  nodes: number[];
}

export interface CreateAssignmentData {
  tariffid: number | null;
  period: number;
  at: number;
  datefrom: number;
  dateto?: number;
  taxid: number;
  invoice?: number;
  settlement?: number;
  suspended?: number;
  nodes?: number[];
  note?: string;
  value?: number;
  netflag?: number;
}
```

#### 4. Stałe

**Plik:** `src/constants.ts` (aktualizacja)

```typescript
export const SERVICE_TYPES = {
  INTERNET: 1,
  PHONE: 2,
  TV: 3,
  OTHER: 4,
};

export const BILLING_PERIODS = {
  QUARTERLY: 1,
  YEARLY: 2,
  MONTHLY: 3,
  DISPOSABLE: 4,
  CONTINUOUS: 5,
};

export const PERIOD_NAMES: Record<number, string> = {
  1: 'kwartalnie',
  2: 'rocznie',
  3: 'miesięcznie',
  4: 'jednorazowo',
  5: 'ciągle',
};
```

## 📐 UX Principles

Zgodnie z [UX_PRINCIPLES.md](./UX_PRINCIPLES.md):

- **Mobilny first** - komponenty responsywne dla urządzeń terenowych
- **Szybki dostęp** - przycisk "Dodaj zobowiązanie" widoczny od razu
- **Czytelność** - kluczowe informacje (nazwa, cena, prędkość) na pierwszy rzut oka
- **Feedback** - loading states, toast notifications dla akcji
- **Offline-ready** - przygotowanie na przyszłą obsługę offline (obecnie online-only)

## 🎨 Design System

Zgodnie z [CODING_STANDARDS.md](./CODING_STANDARDS.md):

### Komponenty do użycia

Z `src/components/ui/`:
- `Button` - akcje (dodaj, anuluj, zapisz)
- `Card` - kontener dla zobowiązań
- `Badge` - status, typ usługi
- `Select` - wybór taryfy, okresu, VAT
- `Input` - cena, notatka
- `Modal` - formularz dodawania

### Stylowanie

- Używać CSS variables z `design-system.css`
- Klasy Bootstrap dla layoutu
- Ikony z `lucide-react`
- Kolory semantyczne (`--color-primary-*`, `--color-success-*`)

## 🧪 Weryfikacja

Po implementacji frontendu:

### 1. Testy manualne w przeglądarce

**Scenariusz 1: Przeglądanie zobowiązań**
- Otworzyć kartę klienta
- Sprawdzić sekcję "Zobowiązania"
- Zweryfikować wyświetlanie: nazwa, cena, prędkości, status

**Scenariusz 2: Dodawanie zobowiązania**
- Kliknąć "Dodaj zobowiązanie"
- Wybrać taryfę z listy
- Wypełnić parametry
- Zapisać
- Sprawdzić czy zobowiązanie pojawia się na liście

**Scenariusz 3: Walidacja**
- Spróbować zapisać bez wyboru taryfy
- Sprawdzić komunikaty błędów

### 2. Build test

```bash
cd /var/www/html/lms/webapp/lms-frontend
npm run build
# Powinien zakończyć się sukcesem
```

### 3. Weryfikacja w bazie

```sql
SELECT 
  a.id, 
  c.lastname,
  t.name AS tariff_name, 
  a.value, 
  a.period 
FROM assignments a 
LEFT JOIN tariffs t ON t.id = a.tariffid 
LEFT JOIN customers c ON c.id = a.customerid
ORDER BY a.id DESC 
LIMIT 10;
```

## 📊 Status

| Komponent | Backend | Frontend | Testy |
|-----------|---------|----------|-------|
| Lista taryf | ✅ Gotowe | ✅ Gotowe | ✅ Ok |
| Lista zobowiązań | ✅ Gotowe | ✅ Gotowe | ✅ Ok |
| Dodawanie zobowiązania | ✅ Gotowe | ✅ Gotowe | ✅ Ok |
| Edycja zobowiązania | ❌ Nie planowane | ❌ Nie planowane | - |
| Usuwanie zobowiązania | ❌ Nie planowane | ❌ Nie planowane | - |

## 🔮 Przyszłe rozszerzenia

**Nie uwzględnione w obecnej wersji:**

- **Promocje** - schematy promocyjne z okresami próbnymi
- **Zniżki** - procentowe/kwotowe rabaty
- **Edycja zobowiązań** - modyfikacja istniejących
- **Usuwanie zobowiązań** - usuwanie z walidacją
- **Historia zmian** - audit log dla zobowiązań
- **Zaawansowane powiązania** - wybór węzłów z checkboxami
- **Zarządzanie istniejącymi** - zawieszanie/wznawianie przy dodawaniu nowego

Te funkcje mogą być dodane w kolejnych iteracjach jeśli zajdzie potrzeba.

---

**Ostatnia aktualizacja:** 2025-12-21
