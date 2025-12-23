# 📚 Indeks Dokumentacji - LMS Mobile PWA

## 🎯 Szybki Start

1. **[README.md](./README.md)** - Przegląd projektu, quick start, stack technologiczny
2. **[QUICK_START.md](../QUICK_START.md)** - Szybki start dla deweloperów

---

## 📖 Główna Dokumentacja

### Dla Wszystkich

- **[README.md](./README.md)** - Główny dokument projektu
  - Cel projektu
  - Struktura katalogów
  - Quick start
  - Stack technologiczny
  - Aktualny stan (snapshot)
  - Główne funkcjonalności

### Dla Deweloperów

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Architektura systemu
  - Przegląd architektury
  - Przepływ żądań
  - Wzorce projektowe
  - Struktura bazy danych
  - Bezpieczeństwo

- **[CODING_STANDARDS.md](./CODING_STANDARDS.md)** - Standardy kodowania
  - CZEGO UNIKAĆ (anti-patterns)
  - CZEGO SIĘ TRZYMAĆ (best practices)
  - Konwencje nazewnictwa
  - Formatowanie kodu
  - Code review checklist

- **[WORKFLOWS.md](./WORKFLOWS.md)** - Przepływy pracy
  - Zasada 3 kroków (Planowanie → Implementacja → Weryfikacja)
  - Przykłady pełnych przepływów
  - Template dla nowych funkcjonalności

- **[API.md](./API.md)** - Dokumentacja REST API
  - Autoryzacja JWT
  - Endpointy (klienci, węzły, zgłoszenia, sieci, dashboard)
  - Format błędów
  - Przykłady użycia (curl, JavaScript)

- **[AI_NAMING_GUIDE.md](./AI_NAMING_GUIDE.md)** - Uproszczone nazewnictwo (węzły/komputery/urządzenia) dla agentów AI

- **[MOBILE_APP_REFERENCE.md](./MOBILE_APP_REFERENCE.md)** - Referencja dla Aplikacji Mobilnej
  - Struktura bazy danych (customers, nodes, networks, macs)
  - Statusy klientów i stany komputerów (access, warning/notice, lastonline)
  - Mechanizm wykrywania online/offline
  - Przykładowe zapytania SQL
  - Relacje między tabelami

- **[FORMS_DESIGN.md](./FORMS_DESIGN.md)** - Projektowanie Formularzy
  - Analiza formularza dodawania klienta w LMS
  - Projekt formularza mobilnego (9 kroków)
  - Integracja z GUS API
  - Lista wszystkich pól i ich priorytetów
  - Komponenty do implementacji

- **[DESIGN_SYSTEM.md](../webapp/lms-frontend/DESIGN_SYSTEM.md)** - System Designu Frontendu
  - Paleta kolorów i typografia
  - Biblioteka komponentów (Button, Input, Card)
  - Standardy UI (standard input style)
  - Layout i spacing
- **[UX_PRINCIPLES.md](./UX_PRINCIPLES.md)** - Założenia UX dla pracy w terenie
  - Intuicyjność i szybkie akcje
  - Minimalna liczba kroków
  - Czytelność w trudnych warunkach
  - Ergonomia dotykowa

- **[DASHBOARD.md](./DASHBOARD.md)** - Dokumentacja Dashboardu
  - Struktura dashboardu
  - Komponenty (StatsWidget, QuickActions, UrgentTasks, SearchBar)
  - API endpoint `/api/dashboard/stats`
  - Responsywność i priorytetyzacja informacji

### Dla DevOps

- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Wdrożenie
  - Wymagania systemowe
  - Instalacja (backend, frontend, Apache)
  - Aktualizacja
  - Bezpieczeństwo (HTTPS, JWT, uprawnienia)
  - Monitoring i logi
  - Troubleshooting

- **[TROUBLESHOOTING.md](./TROUBLESHOOTING.md)** - Rozwiązywanie Problemów
  - Typowe problemy i rozwiązania
  - **System logowania API** - jak używać logów, funkcja `api_log()`
  - Checklist debugowania

- **[GIT.md](./GIT.md)** - Zarządzanie Kodem i Git
  - Standardy commitów (Conventional Commits)
  - Workflow i podstawowe komendy
  - Jak dodawać pliki z częściowo ignorowanych katalogów
  - Checklist przed commitem

### Moduły i Integracje

- **[KSEF.md](./KSEF.md)** - Integracja z Krajowym Systemem e-Faktur
  - Architektura integracji
  - Konfiguracja tokenu KSeF
  - Moduły wysyłania i statusu faktur
  - Skrypty CLI (sync, send)
  - API KSeF 2.0

- **[KSEF_CODING_STANDARDS.md](./KSEF_CODING_STANDARDS.md)** - Standardy kodowania KSeF
  - Wzorce zgodne z LMS
  - Struktura plików
  - Konwencje nazewnictwa
  - Checklist przed commitem

### Dla Product Owner / Project Manager


- **[TODO.md](./TODO.md)** - Lista zadań i roadmapa
  - Priorytety (Wysoki/Średni/Niski)
  - Backend tasks
  - Frontend tasks
  - Testy
  - Dokumentacja
  - Znane błędy
  - Roadmapa

---

## 🔍 Szybkie Wyszukiwanie

### Chcę...

- **...dodać nową funkcjonalność** → [WORKFLOWS.md](./WORKFLOWS.md) (Zasada 3 kroków)
- **...naprawić błąd** → [CODING_STANDARDS.md](./CODING_STANDARDS.md) (Anti-patterns)
- **...zrozumieć architekturę** → [ARCHITECTURE.md](./ARCHITECTURE.md)
- **...dodać endpoint API** → [API.md](./API.md) + [WORKFLOWS.md](./WORKFLOWS.md)
- **...zrozumieć dashboard** → [DASHBOARD.md](./DASHBOARD.md)
- **...zaprojektować formularz** → [FORMS_DESIGN.md](./FORMS_DESIGN.md)
- **...sprawdzić założenia UX** → [UX_PRINCIPLES.md](./UX_PRINCIPLES.md)
- **...sprawdzić strukturę bazy danych** → [MOBILE_APP_REFERENCE.md](./MOBILE_APP_REFERENCE.md)
- **...zdeployować na produkcję** → [DEPLOYMENT.md](./DEPLOYMENT.md)
- **...sprawdzić logi API** → [TROUBLESHOOTING.md](./TROUBLESHOOTING.md#system-logowania-api)
- **...zrobić commit** → [GIT.md](./GIT.md) (standardy commitów)
- **...zobaczyć co jest do zrobienia** → [TODO.md](./TODO.md)
- **...sprawdzić standardy kodowania** → [CODING_STANDARDS.md](./CODING_STANDARDS.md)

---

## 📋 Checklist dla Nowych Deweloperów

1. ✅ Przeczytaj [README.md](./README.md) - zrozum cel projektu
2. ✅ Przeczytaj [ARCHITECTURE.md](./ARCHITECTURE.md) - zrozum jak działa system
3. ✅ Przeczytaj [CODING_STANDARDS.md](./CODING_STANDARDS.md) - poznaj standardy
4. ✅ Przeczytaj [WORKFLOWS.md](./WORKFLOWS.md) - poznaj przepływy pracy
5. ✅ Sprawdź [TODO.md](./TODO.md) - zobacz co jest do zrobienia
6. ✅ Uruchom lokalnie ([QUICK_START.md](../QUICK_START.md))
7. ✅ Zrób pierwszy commit zgodnie ze standardami

---

## 🔄 Aktualizacja Dokumentacji

**Kiedy aktualizować:**

- ✅ Po dodaniu nowej funkcjonalności → zaktualizuj [TODO.md](./TODO.md)
- ✅ Po zmianie architektury → zaktualizuj [ARCHITECTURE.md](./ARCHITECTURE.md)
- ✅ Po dodaniu endpointu → zaktualizuj [API.md](./API.md)
- ✅ Po zmianie standardów → zaktualizuj [CODING_STANDARDS.md](./CODING_STANDARDS.md)
- ✅ Po zmianie procesu → zaktualizuj [WORKFLOWS.md](./WORKFLOWS.md)

**Ostatnia aktualizacja:** 2025-01-27

---

## 📞 Wsparcie

- **Pytania techniczne:** Sprawdź odpowiednią sekcję w dokumentacji
- **Błędy:** Zobacz [TODO.md](./TODO.md) → "Znane Błędy"
- **Nowe funkcje:** Zobacz [WORKFLOWS.md](./WORKFLOWS.md) → "Zasada 3 Kroków"

---

**Wersja dokumentacji:** 1.0.0
