# Repository Guidelines

## Project Structure & Module Organization
Repozytorium laczy backend LMS z frontendem React PWA.
- `lms/` zawiera glowna aplikacje LMS w PHP; lokalne API jest w `lms/api/` (szczegolnie `lms/api/index.php`).
- `webapp/lms-frontend/` to React + TypeScript PWA; zrodla sa w `webapp/lms-frontend/src/`.
- `docs/` zawiera dokumentacje projektu (architektura, workflow, troubleshooting).
- `smarty/` to kopia zaleznosci Smarty uzywanej przez LMS.

## Current Context (Mobile PWA)
Budujemy LMS Mobile PWA dla technikow terenowych, zgodnie z logika LMS (bez zmian w bazie i core). Kluczowe moduly to klienci, wezly, helpdesk i terminarz (events).
Dokumentacja kontekstu i UX:
- `GEMINI.md` (aktualny cel projektu i wskazowki)
- `docs/INDEX.md` (spis dokumentacji)
- `docs/README.md` (status i funkcje PWA)
- `docs/UX_PRINCIPLES.md` (UX w terenie)
- `docs/MOBILE_APP_REFERENCE.md` (model danych LMS dla PWA)
- `docs/API.md` + `api_documentation.yaml` (API)

## Build, Test, and Development Commands
Uruchamiaj komendy z podanego katalogu:
- `cd webapp/lms-frontend && npm run dev` startuje Vite dev server pod `http://localhost:5173/app/`.
- `cd webapp/lms-frontend && npm run build` buduje produkcyjny PWA do `webapp/lms-frontend/dist/`.
- `cd webapp/lms-frontend && npm run lint` uruchamia ESLint dla TypeScript/React.
- `cd webapp/lms-frontend && npm run preview` serwuje lokalnie build produkcyjny.
- `cd lms && composer install` instaluje zaleznosci PHP przy pracy nad core LMS.

## Coding Style & Naming Conventions
Stosuj `docs/CODING_STANDARDS.md`.
- PHP: PSR-12, 4 spacje, max 120 znakow w linii, uzywaj managerow LMS zamiast surowego SQL.
- TypeScript/React: 2 spacje, sredniki, pojedyncze cudzyslowy w JSX, podwojne dla stringow.
- Nazewnictwo: PHP handlery `snake_case`, klasy PHP i komponenty TS `PascalCase`, zmienne i hooki `camelCase`.

## Testing Guidelines
- Manualne scenariusze testow PWA i API sa w `TESTING.md`.
- PHPUnit jest skonfigurowany przez `lms/phpunit.xml` dla `lms/tests/`, jesli katalog istnieje.
- Brak dedykowanych skryptow testow frontendowych w `webapp/lms-frontend`; zmiany UI weryfikuj manualnie.

## Commit & Pull Request Guidelines
Uzywaj Conventional Commits z `docs/GIT.md` (np. `feat:`, `fix:`, `docs:`). Temat do 50 znakow, czas terazniejszy, bez kropki na koncu.
PR powinien zawierac:
- Krotkie podsumowanie i zakres zmian.
- Linki do powiazanych zadan/issue.
- Informacje o testach (komendy lub testy manualne).
- Zrzuty ekranu dla zmian UI oraz wymagane zmiany konfiguracji (np. `Alias /api`, `Alias /app`).

## Configuration & Security Notes
- W dev moze byc potrzebne ustawienie API base URL w `webapp/lms-frontend/src/services/api.ts`.
- Nie commituj `vendor/`, `node_modules/`, `dist/`, cache ani sekretow; patrz `docs/GIT.md`.
