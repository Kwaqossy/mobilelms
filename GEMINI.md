# Przegląd Projektu LMS (LAN Management System)

Ten dokument zawiera podsumowanie projektu LMS, jego strukturę oraz kluczowe informacje ułatwiające efektywną współpracę i rozwój.

## 1. Mapa Dokumentacji Technicznej
Pełna dokumentacja projektu znajduje się w katalogu `docs/`. Kluczowe pliki to:

### Fundamenty i Architektura
*   [INDEX.md](file:///var/www/html/lms/docs/INDEX.md) - Główny spis treści dokumentacji.
*   [ARCHITECTURE.md](file:///var/www/html/lms/docs/ARCHITECTURE.md) - Architektura systemu, przepływ danych i wzorce.
*   [API.md](file:///var/www/html/lms/docs/API.md) - Dokumentacja endpointów REST API i autoryzacji JWT.
*   [api_documentation.yaml](file:///var/www/html/lms/api_documentation.yaml) - Specyfikacja OpenAPI (Swagger).
*   [ACL.md](file:///var/www/html/lms/docs/ACL.md) - Szczegóły systemu uprawnień.
*   [MOBILE_APP_REFERENCE.md](file:///var/www/html/lms/docs/MOBILE_APP_REFERENCE.md) - Referencje bazy danych i logika biznesowa PWA.

### Rozwój i Standardy
*   [WORKFLOWS.md](file:///var/www/html/lms/docs/WORKFLOWS.md) - Przepływy pracy (Zasada 3 kroków: Plan → Implementacja → Weryfikacja).
*   [CODING_STANDARDS.md](file:///var/www/html/lms/docs/CODING_STANDARDS.md) - Standardy kodowania i best practices.
*   [GIT.md](file:///var/www/html/lms/docs/GIT.md) - Standardy commitów i workflow Git.
*   [TODO.md](file:///var/www/html/lms/docs/TODO.md) - Roadmapa, lista zadań i znane błędy.

### Moduły i UI/UX
*   [FORMS_DESIGN.md](file:///var/www/html/lms/docs/FORMS_DESIGN.md) - Projektowanie złożonych formularzy i integracja z GUS.
*   [UX_PRINCIPLES.md](file:///var/www/html/lms/docs/UX_PRINCIPLES.md) - Zasady UX dla aplikacji mobilnej w terenie.
*   [DASHBOARD.md](file:///var/www/html/lms/docs/DASHBOARD.md) - Struktura i logika dashboardu.
*   [TICKETS_FEATURE_PLAN.md](file:///var/www/html/lms/docs/TICKETS_FEATURE_PLAN.md) - Plan rozwoju modułu zgłoszeń (Helpdesk).
*   [NETWORK_MAP.md](file:///var/www/html/lms/docs/NETWORK_MAP.md) - Dokumentacja mapy sieci i węzłów.

### Utrzymanie i Operacje
*   [DEPLOYMENT.md](file:///var/www/html/lms/docs/DEPLOYMENT.md) - Instrukcje wdrożeniowe, konfiguracja Apache i SSL.
*   [TROUBLESHOOTING.md](file:///var/www/html/lms/docs/TROUBLESHOOTING.md) - Rozwiązywanie problemów i system logowania API.
*   [QUICK_START.md](file:///var/www/html/lms/QUICK_START.md) - Szybki start deweloperski.
*   [TESTING.md](file:///var/www/html/lms/TESTING.md) - Procedury i skrypty testowe.

## 2. Cel Projektu i Architektura

LMS (LAN Management System) to kompleksowa aplikacja do zarządzania sieciami LAN. Obecnie skupiamy się na **LMS Mobile PWA**, która umożliwia pracownikom terenowym zarządzanie kluczowymi danymi.

*   **Backend:** PHP (LMS-UI), Perl, C.
*   **Baza danych:** MariaDB (MySQL compatible).
*   **Frontend:** React + Vite + TypeScript (w katalogu [webapp/lms-frontend](file:///var/www/html/lms/webapp/lms-frontend)).

## 3. Kluczowe Technologie i Narzędzia

### Backend & API
*   **API Path:** `https://lms.kobas.pl/api/` (Punkt wejścia: `lms/api/index.php`)
*   **WAŻNE:** API jest **nasze własne**, tworzone specjalnie dla aplikacji mobilnej PWA. Oryginalny LMS nie ma swojego REST API - korzysta z sesji PHP i Smarty templates.
*   **Specyfikacja:** [api_documentation.yaml](file:///var/www/html/lms/api_documentation.yaml)
*   **Autoryzacja:** JWT (tokeny odświeżane automatycznie).
*   **Kluczowe:** Przy inicjalizacji komponentów LMS z JWT, należy przekazać `$user_id` do `init_lms_components()` aby `Auth::GetCurrentUser()` działał poprawnie.

### Frontend (PWA)
*   **Lokalizacja:** `/var/www/html/lms/webapp/lms-frontend`
*   **Stack:** React, Vite, TS, Bootstrap (stylizacja), Lucide React (ikony).
*   **Budowanie:** `npm run build` wewnątrz katalogu frontendu. Pliki wynikowe trafiają do `dist/`.

### Narzędzia i Integracje

W projekcie korzystamy z dwóch rodzajów narzędzi, które uzupełniają się nawzajem:

#### 1. Natywne Narzędzia Antigravity (Zalecane)
Jako agent AI mam bezpośredni dostęp do systemu poprzez wbudowane funkcje:
*   **Filesystem:** Bezpośredni odczyt/zapis plików w `/var/www/html/lms`.
*   **Terminal:** Wykonywanie komend shell, sprawdzanie statusów procesów (PM2), logów Apache, etc.
*   **Browser:** Interakcja z aplikacją PWA przez Puppeteera (testowanie UI/UX).

#### 2. Serwery MCP (Zarządzane przez PM2)
W katalogu `.mcp/` znajduje się konfiguracja dedykowanych serwerów MCP, które mogą być używane przez inne procesy lub jako rozszerzenia:
*   **lms-db:** Dostęp do bazy MariaDB (używa `dbhub.toml`). Status: `online` (PM2).
*   **lms-filesystem:** Dodatkowa warstwa dostępu do plików. Status: `online` (PM2).
*   **lms-git:** Operacje na repozytorium Git. Status: `online` (PM2).
*   **lms-puppeteer:** Osobna instancja Puppeteera. Status: `online` (PM2).

**Zasada działania:** Ja (jako agent) używam swoich natywnych narzędzi "pod maską", co pozwala mi na szybszą i bardziej precyzyjną pracę. Serwery MCP w PM2 zapewniają stałą infrastrukturę dostępną dla całego środowiska deweloperskiego.

## 4. Struktura Projektu

*   `/var/www/html/lms/lms/`: Rdzeń aplikacji (PHP/Smarty).
*   `/var/www/html/lms/webapp/lms-frontend/`: Nowoczesny frontend PWA.
*   `/var/www/html/lms/api_documentation.yaml`: Dokumentacja OpenAPI.

## 5. Dostęp do Bazy Danych
*   **Baza:** `lms`
*   **Użytkownik:** `root`
*   **Hasło:** `slawek123`
*   **Logi błędów:** `/var/log/apache2/error.log`

## 6. Konwencje i Interakcja z Bazą
*   W PHP używamy warstwy `LMSDB` (metody: `Execute()`, `GetAll()`, `GetRow()`, `GetOne()`, `GetLastInsertID()`).
*   **Krytyczne:** Błędy w interakcji z bazą często skutkują pustymi odpowiedziami API (zawsze sprawdzaj logi Apache).

## 7. Najważniejsze Wnioski z Ostatnich Interakcji
*   **Routing:** API wymaga poprawnej konfiguracji `.htaccess` i `$base_path` w `index.php`.
*   **Zapisywanie:** Przy dodawaniu węzłów (`nodes`) należy uważać na ograniczenia klucza obcego `network_id` i pole `address`.
*   **Global Search:** Zmodernizowany mechanizm wyszukiwania. Obsługuje teraz zapytania o **adres** (ulica, miasto, kod), **kontakt** (email, telefon, nazwa) oraz ACL. Zwraca pełne dane klienta (adres, imię, nazwisko) do poprawnego wyświetlania we frontendzie.
*   **Node Display:** Poprawiona wizualizacja węzłów w `ClientDetail` – dodano kropkę statusu (online/offline) i wyświetlanie adresu IP.
*   **Helpdesk Permissions:** Użytkownik musi być **właścicielem kategorii** (`rtcategoryusers`) aby móc tworzyć zgłoszenia. Same uprawnienia ACL i kolejki (`rtrights`) nie wystarczą!