# 📱 LMS Mobile PWA - Dokumentacja Projektu

## 🎯 Cel Projektu

Progressive Web App (PWA) dla techników terenowych systemu LMS (Lan Management System). Aplikacja umożliwia zarządzanie klientami, węzłami sieciowymi, zgłoszeniami serwisowymi oraz pracę w trybie offline.

**Wersja:** 1.0.0  
**Data rozpoczęcia:** 2025-01-27  
**Status:** 🟢 W produkcji (90% gotowe)

**Domeny:**
- **Frontend (PWA):** `https://mobilelms.kobas.pl`
- **Backend API:** `https://lms.kobas.pl/api`
- **LMS (główny system):** `https://lms.kobas.pl`

---

## 📌 Aktualny stan (snapshot)

- **GUS API:** `/api/gus/search` działa dla `type=ten` (NIP); brak `regon` i `rbe`.
- **Formularz klienta:** używany jest `ClientAddWizardNew` (kroki + sekcje), z `AddressForm`, `CollapsibleSection`, `GusSearchInput`.
- **Stabilność UI:** `ErrorBoundary` jest podłączony w `src/main.tsx`.
- **Sesja JWT:** działa auto-odświeżanie tokenu (`useTokenRefresh` w `AppShell`).
- **JWT secret:** odczyt z configu jest, ale w kodzie istnieje fallback domyślnego klucza (do usunięcia).
- **Skeleton UI:** `SkeletonLoader` istnieje, ale nie jest użyty we wszystkich listach.

---

## 📚 Struktura Dokumentacji

1. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Architektura systemu, stack technologiczny, wzorce projektowe
2. **[CODING_STANDARDS.md](./CODING_STANDARDS.md)** - Standardy kodowania, konwencje, best practices
3. **[WORKFLOWS.md](./WORKFLOWS.md)** - Przepływy pracy (zasada 3 kroków), procesy deweloperskie
4. **[TODO.md](./TODO.md)** - Lista zadań, roadmapa, priorytety
5. **[API.md](./API.md)** - Dokumentacja REST API, endpointy, autoryzacja
6. **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Wdrożenie, konfiguracja serwera, CI/CD
7. **[DOMAINS.md](./DOMAINS.md)** - Konfiguracja domen (mobilelms.kobas.pl, lms.kobas.pl)
8. **[TROUBLESHOOTING.md](./TROUBLESHOOTING.md)** - Rozwiązywanie problemów, debugowanie
9. **[UX_PRINCIPLES.md](./UX_PRINCIPLES.md)** - Założenia UX dla pracy w terenie

---

## 🏗️ Struktura Projektu

```
/var/www/html/lms/
├── docs/                    # 📚 Dokumentacja projektu
│   ├── README.md           # Ten plik
│   ├── ARCHITECTURE.md     # Architektura systemu
│   ├── CODING_STANDARDS.md # Standardy kodowania
│   ├── WORKFLOWS.md        # Przepływy pracy
│   ├── TODO.md             # Lista zadań
│   ├── API.md              # Dokumentacja API
│   └── DEPLOYMENT.md       # Wdrożenie
│
├── lms/                    # Backend PHP (LMS Core)
│   ├── api/
│   │   └── index.php       # 🎯 Główny endpoint API
│   ├── lib/
│   │   └── LMSManagers/    # Manager classes (Customer, Node, Helpdesk)
│   └── vendor/             # Composer dependencies
│
└── webapp/
    └── lms-frontend/        # Frontend React + TypeScript
        ├── src/
        │   ├── components/  # Komponenty React
        │   ├── services/    # API client
        │   └── App.tsx      # Główny komponent
        ├── package.json
        └── vite.config.ts   # Konfiguracja Vite + PWA
```

---

## 🚀 Quick Start

### Wymagania

- **Backend:** PHP 7.4+, MySQL 5.7+, Apache 2.4+
- **Frontend:** Node.js 18+, npm/yarn
- **LMS:** Instalacja LMS (lms.org.pl)

### Instalacja

```bash
# Backend (już zainstalowany w /var/www/html/lms)
# Sprawdź konfigurację w /etc/lms/lms.ini

# Frontend
cd /var/www/html/lms/webapp/lms-frontend
npm install
npm run build

# Apache (już skonfigurowany w /etc/apache2/sites-available/000-default.conf)
# /app/ → frontend
# /api → backend
```

### Uruchomienie

```bash
# Development
cd webapp/lms-frontend
npm run dev

# Production
npm run build
# Pliki w dist/ są serwowane przez Apache
```

---

## 🎨 Stack Technologiczny

### Backend
- **PHP 7.4+** - Język programowania
- **LMS Core** - Istniejący system zarządzania siecią
- **JWT (Firebase)** - Autoryzacja
- **MySQL** - Baza danych
- **Apache** - Serwer WWW

### Frontend
- **React 18** - Framework UI
- **TypeScript** - Typowanie statyczne
- **Vite** - Build tool
- **VitePWA** - Service Worker, manifest
- **React Router** - Routing
- **Bootstrap 5** - CSS framework
- **Leaflet** - Mapy
- **html5-qrcode** - Skaner kodów

---

## 📋 Główne Funkcjonalności

### ✅ Zaimplementowane

- [x] **Autoryzacja JWT** - Logowanie, tokeny
- [x] **Dashboard** - Przegląd sytuacji z widgetami statystyk, quick actions, pilne zadania
- [x] **Zarządzanie klientami** - Lista, szczegóły, wyszukiwanie
- [x] **Dodawanie klientów w terenie** - Wizard (dane → adres → kontakt → urządzenie)
- [x] **Zarządzanie węzłami** - Lista, edycja MAC/IP, GPS
- [x] **System zgłoszeń** - Lista, szczegóły, zmiana statusu
- [x] **Mapa z lokalizacjami** - OpenStreetMap/Leaflet
- [x] **Skaner kodów** - QR/Barcode (MAC, numery seryjne)
- [x] **PWA** - Service Worker, manifest, instalacja
- [x] **Mobile-first UI** - Bottom navigation, touch targets
- [x] **Design System** - Spójne komponenty UI (Card, Button, Badge, etc.)

### 🔨 Do dopracowania

- [ ] Integracja skanera z formularzami (auto-wypełnianie)
- [ ] Pull-to-refresh
- [ ] Offline mode (cache strategy)
- [ ] Nawigacja do Google Maps (deep link)
- [ ] Ciemny motyw (opcjonalny)
- [ ] Testy jednostkowe
- [ ] Ostatnie aktywności na dashboardzie
- [ ] Globalne wyszukiwanie z autocomplete

---

## 🔐 Bezpieczeństwo

- **JWT tokens** - 1 godzina ważności
- **HTTPS** - Wymagane w produkcji
- **SQL Injection** - Prepared statements (LMS DB wrapper)
- **XSS** - React automatycznie escapuje
- **CORS** - Skonfigurowany w Apache

---

## 📞 Kontakt i Wsparcie

- **Dokumentacja LMS:** https://docs.lms.org.pl
- **API Endpoint:** `/api` (zobacz [API.md](./API.md))
- **Frontend:** `/app/`

---

## 📝 Changelog

### v1.1.0 (2025-01-27)
- ✅ **Dashboard** - Przeprojektowany dashboard z widgetami statystyk
- ✅ **Quick Actions** - Szybkie akcje na dashboardzie
- ✅ **Pilne zadania** - Lista zadań z deadline i węzłów z ostrzeżeniem
- ✅ **Globalne wyszukiwanie** - SearchBar na dashboardzie
- ✅ **Design System** - Migracja komponentów do spójnego design systemu
- ✅ **API Dashboard Stats** - Endpoint `/api/dashboard/stats` z agregacją statystyk
- ✅ **Ulepszona nawigacja** - Dashboard jako główna strona, lista klientów na `/clients`

### v1.0.0 (2025-01-27)
- ✅ Podstawowa funkcjonalność PWA
- ✅ API endpoints dla klientów, węzłów, zgłoszeń
- ✅ Mobile-first UI
- ✅ Skaner kodów i mapy

---

**Ostatnia aktualizacja:** 2025-12-19
