# Przegląd Projektu LMS (LAN Management System)

Ten dokument zawiera podsumowanie projektu LMS, jego strukturę oraz kluczowe informacje ułatwiające efektywną współpracę i rozwój.

## 1. Mapa Dokumentacji Technicznej
Pełna dokumentacja projektu znajduje się w katalogu `docs/`. Kluczowe pliki to:
*   [INDEX.md](file:///var/www/html/lms/docs/INDEX.md) - Główny spis treści dokumentacji.
*   [ARCHITECTURE.md](file:///var/www/html/lms/docs/ARCHITECTURE.md) - Detale architektury backendu i frontendu.
*   [API.md](file:///var/www/html/lms/docs/API.md) - Dokumentacja endpointów REST API.
*   [MOBILE_APP_REFERENCE.md](file:///var/www/html/lms/docs/MOBILE_APP_REFERENCE.md) - Referencje bazodanowe i logika biznesowa dla aplikacji mobilnej.
*   [ACL.md](file:///var/www/html/lms/docs/ACL.md) - Szczegóły systemu uprawnień.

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

### Narzędzia MCP (Zalecane użycie)
*   **mysql:** Używaj do sprawdzania danych i struktury bazy `lms`.
*   **filesystem:** Główne repozytorium to `/var/www/html/lms`.
*   **puppeteer:** Używaj do weryfikacji zmian w interfejsie PWA na różnych rozdzielczościach.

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
*   **Global Search:** Implementacja wyszukiwania obsługuje ACL i filtruje wyniki (klienci, węzły) na podstawie uprawnień użytkownika.
*   **Helpdesk Permissions:** Użytkownik musi być **właścicielem kategorii** (`rtcategoryusers`) aby móc tworzyć zgłoszenia. Same uprawnienia ACL i kolejki (`rtrights`) nie wystarczą!