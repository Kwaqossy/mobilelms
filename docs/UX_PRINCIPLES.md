# UX - Zalozenia Projektowe (Warunki Terenowe)

## Cel
Aplikacja mobilna LMS ma wspierac technikow terenowych w trudnych warunkach pracy. Interfejs musi byc intuicyjny, szybki i czytelny w roznych sytuacjach (slonce, deszcz, zimno, rekawiczki, slaba lacznosc). Te zalozenia sa nadrzedne wobec detali wizualnych.

---

## Uzytkownicy i Kontekst
- Technicy terenowi pracujacy w terenie (klienci, szafy, dachy, instalacje).
- Czeste przerwy, rozproszenia, brak czasu na "dokladne czytanie".
- Zmienna lacznosc i ograniczony zasieg.
- Urzadzenia mobilne, obsluga jedna reka, czasem w rekawiczkach.

---

## Zasady Projektowe (Priorytetowe)

### 1) Minimalna liczba krokow
- Redukuj kroki do niezbednego minimum.
- Pola opcjonalne ukrywaj domyslnie (progresywne ujawnianie).
- Zawsze dawaj "Pomin" dla krokow opcjonalnych.

### 2) Szybkie akcje i minimalne wpisywanie
- Preferuj wybory z list, przelaczniki, przyciski akcji.
- Stosuj autofill, domyslne wartosci i skanery (kod QR/Barcode).
- Unikaj wielolinijkowych opisow w wymaganych polach.

### 3) Czytelna hierarchia informacji
- Kazda wartosc musi miec jasna etykiete (Nazwa / IP / MAC itp.).
- Wartosci techniczne (IP, MAC) prezentuj monospace i w "blokach".
- Stosuj wyrazne odstepy i naglowki sekcji.

### 4) Widocznosc w trudnych warunkach
- Kontrast i rozmiary tekstu maja pierwszenstwo przed dekoracja.
- Zapewnij czytelnosc przy slabym i ostrym swietle.
- Unikaj subtelnych roznic koloru jako jedynego rozroznienia.

### 5) Odpornosc na bledy i przerwy
- Walidacja natychmiastowa, z jasnym komunikatem przy polu.
- Zachowuj dane lokalnie (draft) przy dluzszych formularzach.
- Zapobiegaj utracie danych przy rozlaczeniu.

### 6) Dotyk i ergonomia
- Duze cele dotykowe (przyciski, pola, selecty).
- Bezpieczne odstepy miedzy akcjami destrukcyjnymi.
- Jednoreczna obsluga (najczestsze akcje na dole/latwe do siegniecia).

### 7) Szybki feedback
- Widoczne stany: loading, success, error.
- Natychmiastowe potwierdzenie wykonania akcji.
- Komunikaty zorientowane na nastepny krok.

---

## Praktyczne wskazowki UI

- **Etykiety zawsze widoczne** (nie tylko placeholdery).
- **Bloki informacji** dla danych technicznych (IP, MAC, GPS).
- **Sekcje tematyczne**: podstawowe, siec, lokalizacja, notatki.
- **Domyslne skroty**: szybkie akcje na gorze widoku.
- **Tryb podgladu** musi byc czytelny bez przechodzenia w edycje.

---

## Sprawdzenie przy zmianach UI

Kazda zmiana UI powinna przejsc przez checkliste:
- Czy liczba krokow/akcji nie wzrosla bez uzasadnienia?
- Czy najwazniejsze dane sa czytelne na pierwszy rzut oka?
- Czy da sie wykonac zadanie szybko, bez zbednego wpisywania?
- Czy UI ma sens przy slabym swietle i jednym kciuku?
- Czy ryzyko utraty danych jest minimalne?

---

## Powiazane dokumenty
- `docs/UX_ANALYSIS_CLIENT_ADD.md`
- `docs/FORMS_DESIGN.md`
- `docs/DASHBOARD.md`
