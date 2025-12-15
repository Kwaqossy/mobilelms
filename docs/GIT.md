# 📦 Git - Zarządzanie Kodem

## 📋 Standardy Commitów

Projekt używa **Conventional Commits** dla lepszej czytelności historii.

### Format Commitu

```
<type>: <subject>

<body (opcjonalne)>

<footer (opcjonalne)>
```

### Typy Commitów

- **`feat:`** - Nowa funkcjonalność
- **`fix:`** - Naprawa błędu
- **`docs:`** - Zmiany w dokumentacji
- **`style:`** - Formatowanie kodu (nie zmienia logiki)
- **`refactor:`** - Refaktoryzacja kodu (bez zmiany funkcjonalności)
- **`test:`** - Dodanie lub zmiana testów
- **`chore:`** - Zmiany w build process, dependencies, itp.
- **`perf:`** - Optymalizacja wydajności

### Przykłady

```bash
# Nowa funkcjonalność
git commit -m "feat: add user logout functionality"

# Naprawa błędu
git commit -m "fix: correct JWT token validation in middleware"

# Dokumentacja
git commit -m "docs: add logging system documentation"

# Refaktoryzacja
git commit -m "refactor: extract API logging to separate function"

# Z większym opisem
git commit -m "feat: add mobile API with JWT authentication

- Add REST API endpoint at lms/api/index.php
- Implement JWT token-based authentication
- Add login endpoint with token generation
- Add comprehensive logging system"
```

### Zasady

1. **Subject** powinien być krótki (max 50 znaków)
2. **Subject** powinien zaczynać się małą literą (po dwukropku)
3. **Body** (jeśli jest) powinien wyjaśniać **co** i **dlaczego**, nie **jak**
4. Używaj czasu teraźniejszego: "add" nie "added", "fix" nie "fixed"
5. Nie kończ subject kropką

---

## 📁 Struktura Repozytorium

### Co jest w repozytorium

✅ **Dodane do gita:**
- `docs/` - Cała dokumentacja
- `webapp/lms-frontend/` - Frontend React (bez `dist/` i `node_modules/`)
- `lms/api/` - Nasze zmiany w API (tylko `index.php` i pomocnicze pliki)
- `.gitignore` - Pliki do ignorowania

❌ **Wykluczone z gita:**
- `lms/vendor/` - Zależności Composer (217MB)
- `lms/lib/` - Biblioteki oryginalnego LMS (16MB)
- `lms/modules/` - Moduły oryginalnego LMS (4.1MB)
- `lms/templates/` - Szablony oryginalnego LMS (3.8MB)
- `lms/userpanel/` - Panel użytkownika (2.5MB)
- `lms/templates_c/` - Cache Smarty (3.2MB)
- `lms/cache/` - Cache (116KB)
- `webapp/lms-frontend/dist/` - Zbudowany frontend
- `webapp/lms-frontend/node_modules/` - Zależności npm
- Wszystkie inne katalogi oryginalnego LMS

### Dlaczego wykluczamy oryginalny LMS?

1. **Rozmiar** - Oryginalny LMS to ~250MB (głównie vendor/)
2. **Nie jest naszym kodem** - To zewnętrzna biblioteka
3. **Instalacja** - LMS jest instalowany osobno na serwerze
4. **Nasze zmiany** - Tylko `lms/api/index.php` jest naszym kodem

---

## 🔧 Podstawowe Komendy

### Status i przeglądanie

```bash
# Status repozytorium
git status

# Krótki status
git status --short

# Historia commitów
git log --oneline

# Historia z grafem
git log --oneline --graph

# Co jest w repozytorium
git ls-files
```

### Dodawanie zmian

```bash
# Dodaj wszystkie zmiany
git add .

# Dodaj konkretny plik
git add lms/api/index.php

# Dodaj wszystkie pliki w katalogu
git add docs/

# Wymuś dodanie (nawet jeśli w .gitignore)
git add -f lms/api/index.php

# Jeśli git add nie działa (np. dla plików w częściowo ignorowanym katalogu)
# Użyj update-index bezpośrednio:
git update-index --add lms/api/index.php
```

### Commity

```bash
# Prosty commit
git commit -m "feat: add new feature"

# Commit z opisem
git commit -m "feat: add new feature

- Add component X
- Add functionality Y
- Fix bug Z"

# Dodaj i commit w jednym (tylko dla śledzonych plików)
git commit -am "fix: quick fix"
```

### Sprawdzanie zmian

```bash
# Różnice w working directory
git diff

# Różnice w staged files
git diff --cached

# Różnice w konkretnym commicie
git show <commit-hash>

# Statystyki zmian
git diff --stat
```

---

## 🚀 Workflow

### Standardowy workflow

1. **Sprawdź status:**
   ```bash
   git status
   ```

2. **Dodaj zmiany:**
   ```bash
   git add <pliki>
   ```

3. **Sprawdź co będzie commitowane:**
   ```bash
   git diff --cached
   ```

4. **Zrób commit zgodnie ze standardami:**
   ```bash
   git commit -m "type: description"
   ```

5. **Sprawdź historię:**
   ```bash
   git log --oneline -5
   ```

### Przykład pełnego workflow

```bash
# 1. Sprawdź co się zmieniło
git status

# 2. Dodaj zmiany
git add lms/api/index.php
git add docs/TROUBLESHOOTING.md

# 3. Sprawdź co będzie commitowane
git diff --cached

# 4. Zrób commit
git commit -m "fix: improve JWT middleware logging

- Add detailed logging for token extraction
- Add error context in api_log function
- Update troubleshooting documentation"

# 5. Sprawdź historię
git log --oneline -3
```

---

## 📝 Checklist przed Commitem

Zgodnie z [CODING_STANDARDS.md](./CODING_STANDARDS.md):

- [ ] Kod kompiluje się bez błędów
- [ ] TypeScript nie ma błędów (`npm run build` w frontend)
- [ ] Używasz managerów LMS zamiast bezpośrednich zapytań SQL
- [ ] Wszystkie błędy są obsłużone (try-catch)
- [ ] Komponenty używają design system
- [ ] Brak hardcoded wartości (użyj config/env)
- [ ] Komentarze dla złożonej logiki
- [ ] Spójne nazewnictwo
- [ ] Commit message zgodny ze standardami

---

## 🔍 Przydatne Komendy

### Sprawdzanie co jest ignorowane

```bash
# Sprawdź czy plik jest ignorowany
git check-ignore -v lms/vendor/

# Sprawdź wszystkie ignorowane pliki
git status --ignored
```

### Sprawdzanie zmian w konkretnym pliku

```bash
# Różnice w pliku
git diff lms/api/index.php

# Historia zmian w pliku
git log --oneline -- lms/api/index.php

# Kto i kiedy zmienił plik
git blame lms/api/index.php
```

### Szukanie w historii

```bash
# Szukaj w commitach
git log --grep="JWT"

# Szukaj w kodzie
git log -S "api_log" --oneline

# Szukaj w konkretnym pliku
git log --all --full-history -- lms/api/index.php
```

---

## ⚠️ Ważne Uwagi

1. **NIE commitować:**
   - `vendor/` - Zainstaluj przez `composer install`
   - `node_modules/` - Zainstaluj przez `npm install`
   - `dist/` - Zbuduj przez `npm run build`
   - Logi (`*.log`)
   - Cache (`lms/cache/`, `lms/templates_c/`)
   - Pliki konfiguracyjne z hasłami (`.env`)

2. **Zawsze commitować:**
   - Zmiany w `lms/api/index.php`
   - Zmiany w `webapp/lms-frontend/src/`
   - Zmiany w `docs/`
   - Zmiany w `.gitignore`

3. **Przed commitem:**
   - Sprawdź `git status`
   - Sprawdź `git diff`
   - Upewnij się, że nie commitujesz niepotrzebnych plików

---

## 📚 Więcej Informacji

- [Conventional Commits](https://www.conventionalcommits.org/)
- [Git Documentation](https://git-scm.com/doc)
- [CODING_STANDARDS.md](./CODING_STANDARDS.md) - Standardy kodowania

---

**Ostatnia aktualizacja:** 2025-12-15
