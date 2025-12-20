# LMS Design System Documentation

## 🎯 Filozofia Designu

Design system LMS został zaprojektowany specjalnie dla **techników i inżynierów** pracujących w terenie. Priorytetami są:

- **Funkcjonalność nad estetyką** - wszystko służy efektywności pracy
- **Czytelność w trudnych warunkach** - duże fonty, wysokie kontrasty
- **Nawigacja jedną ręką** - wszystkie kluczowe elementy w zasięgu kciuka
- **Szybki dostęp do akcji** - FAB i quick actions
- **Offline-first** - aplikacja działa bez internetu

## 🎨 Kolory

### Primary - Techniczny niebieski
```css
--color-primary-500: #2196f3  /* Główny kolor */
--color-primary-600: #1e88e5  /* Hover */
--color-primary-700: #1976d2  /* Active */
```

### Status Colors
```css
--color-success: #4caf50    /* Resolved, success */
--color-warning: #ff9800    /* Open, warnings */
--color-error: #f44336      /* Errors, new tickets */
--color-info: #00bcd4       /* Information */
```

### Dark Mode
Dark mode włącza się automatycznie na podstawie ustawień systemowych (`prefers-color-scheme: dark`).

**Light mode:**
- Background: `#fafafa`
- Surface: `#ffffff`
- Text: `#212121`

**Dark mode:**
- Background: `#121212`
- Surface: `#1e1e1e`
- Text: `#ffffff`

## 📐 Typography

### Font Family
```css
--font-family-base: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
--font-family-mono: 'SF Mono', 'Monaco', 'Inconsolata', 'Roboto Mono', monospace;
```

### Font Sizes
Zwiększone dla lepszej czytelności w terenie:

```css
--font-size-base: 1rem      /* 16px - default */
--font-size-lg: 1.125rem    /* 18px */
--font-size-xl: 1.25rem     /* 20px */
--font-size-2xl: 1.5rem     /* 24px */
--font-size-3xl: 1.875rem   /* 30px */
```

### Font Weights
```css
--font-weight-normal: 400
--font-weight-medium: 500
--font-weight-semibold: 600
--font-weight-bold: 700
```

## 📏 Spacing

System oparty na **4px grid**:

```css
--spacing-1: 0.25rem   /* 4px */
--spacing-2: 0.5rem    /* 8px */
--spacing-3: 0.75rem   /* 12px */
--spacing-4: 1rem      /* 16px */
--spacing-6: 1.5rem    /* 24px */
--spacing-8: 2rem      /* 32px */
--spacing-12: 3rem     /* 48px */
```

## 📱 Touch Targets

Wszystkie interaktywne elementy mają **minimum 44px** dla łatwego klikania kciukiem:

```css
--touch-target-min: 44px          /* Minimum */
--touch-target-comfortable: 48px  /* Komfortowe */
--touch-target-large: 56px        /* Duże (FAB) */
```

## 🧩 Komponenty

### Button

```tsx
import { Button } from './components/ui';

// Variants
<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="success">Success</Button>
<Button variant="error">Error</Button>
<Button variant="ghost">Ghost</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="base">Base</Button>
<Button size="lg">Large</Button>

// Block
<Button block>Full Width</Button>

// Icon button
<Button icon><FaPlus /></Button>
```

### Card

```tsx
import { Card, CardHeader, CardBody, CardFooter } from './components/ui';

<Card>
  <CardHeader>Header</CardHeader>
  <CardBody>Content</CardBody>
  <CardFooter>Footer</CardFooter>
</Card>

// Clickable card
<Card clickable onClick={handleClick}>
  <CardBody>Clickable content</CardBody>
</Card>
```

### Badge

```tsx
import { Badge } from './components/ui';

<Badge variant="primary">Primary</Badge>
<Badge variant="success">Resolved</Badge>
<Badge variant="warning">Open</Badge>
<Badge variant="error">New</Badge>
<Badge variant="info">Info</Badge>
<Badge variant="neutral">Neutral</Badge>
```

### FAB (Floating Action Button)

```tsx
import { FAB } from './components/ui';
import { FaPlus } from 'react-icons/fa';

// Standard FAB
<FAB onClick={handleClick}>
  <FaPlus size={24} />
</FAB>

// Extended FAB with text
<FAB extended onClick={handleClick}>
  <FaPlus /> Dodaj klienta
</FAB>
```

**Pozycjonowanie:** FAB jest automatycznie pozycjonowany w prawym dolnym rogu, powyżej bottom navigation.

### Input

```tsx
import { Input } from './components/ui';

<Input
  label="Nazwa"
  placeholder="Wprowadź nazwę"
  help="Pomocny tekst"
/>

<Input
  label="Email"
  type="email"
  error="Nieprawidłowy email"
/>
```

### Standard Input Style

Wszystkie pola formularzy (edycja klienta, węzła) powinny stosować ujednolicony styl:

```tsx
```tsx
<label style={{ 
  display: 'block', 
  marginBottom: '0.5rem', 
  fontSize: '0.75rem', 
  fontWeight: '600', 
  textTransform: 'uppercase', 
  letterSpacing: '0.04em', 
  color: 'var(--color-text-secondary)' 
}}>
  NAZWA POLA
</label>
<Input 
  style={{ 
    backgroundColor: 'var(--color-bg-input)', 
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-primary)'
  }} 
/>
```

### Form Components Rules

Wszystkie formularze MUSZĄ przestrzegać następujących reguł:

1. **Etykiety (Labels)**
   - Zawsze Uppercase
   - Font size: `0.75rem` (xs)
   - Font weight: `600` (semibold)
   - Color: `var(--color-text-secondary)` (nie używać czystego czarnego/białego)
   - Letter spacing: `0.04em`

2. **Inputs & Selects**
   - Background: `var(--color-bg-input)` (musi być zdefiniowane dla light/dark)
   - Border: `var(--color-border)`
   - Text: `var(--color-text-primary)`
   - Padding: `0.75rem` (spacing-3) - wygodne dla dotyku
   - Radius: `8px` (rounded-base)

3. **Dark Mode dla Formularzy**
   - **Krytyczne:** Tło inputów NIE MOŻE być białe `#ffffff` w trybie ciemnym.
   - Użyj `var(--color-surface-variant)` lub dedykowanego `var(--color-bg-input)`.
   - Selecty muszą mieć zdefiniowany `color` i `background-color`, inaczej przeglądarka wymusi systemowe (często białe).  


## 🗺️ Layout

### Page Structure

```tsx
<div className="page">
  <div className="page-header">
    <h1 className="page-title">Tytuł strony</h1>
  </div>
  <div className="page-content">
    {/* Treść strony */}
  </div>
</div>
```

### Container

```tsx
<div className="container">
  {/* Zawartość z max-width: 1200px */}
</div>

<div className="container-fluid">
  {/* Zawartość full-width */}
</div>
```

### Bottom Navigation

Bottom navigation jest automatycznie dodawana przez `AppShell`. Ma wysokość **64px** + safe area inset.

```css
--bottom-nav-height: 64px
```

## 🎭 Utilities

### Text Utilities

```css
.text-primary      /* Kolor primary */
.text-secondary    /* Kolor secondary */
.text-success      /* Kolor success */
.text-warning      /* Kolor warning */
.text-error        /* Kolor error */

.text-sm           /* Mały font */
.text-base         /* Normalny font */
.text-lg           /* Duży font */
.text-xl           /* Bardzo duży font */

.font-normal       /* Font weight 400 */
.font-medium       /* Font weight 500 */
.font-semibold     /* Font weight 600 */
.font-bold         /* Font weight 700 */
```

### Spacing Utilities

```css
.p-0, .p-1, .p-2, .p-3, .p-4, .p-6, .p-8    /* Padding */
.m-0, .m-1, .m-2, .m-3, .m-4                /* Margin */
```

### Border Radius

```css
.rounded-none      /* Brak zaokrąglenia */
.rounded-sm        /* 4px */
.rounded           /* 8px */
.rounded-lg        /* 12px */
.rounded-full      /* 9999px (koło) */
```

### Shadows

```css
.shadow-xs         /* Bardzo mały cień */
.shadow-sm         /* Mały cień */
.shadow            /* Normalny cień */
.shadow-md         /* Średni cień */
.shadow-lg         /* Duży cień */
.shadow-xl         /* Bardzo duży cień */
```

## 🌙 Dark Mode

Dark mode jest **automatyczny** - aplikacja reaguje na ustawienia systemowe:

```css
@media (prefers-color-scheme: dark) {
  /* Kolory ciemne */
}
```

Wszystkie komponenty automatycznie dostosowują się do dark mode przez CSS variables.

## 📱 Safe Areas

Aplikacja wspiera urządzenia z notchem (iPhone X+) przez safe area insets:

```css
--safe-area-inset-top: env(safe-area-inset-top, 0);
--safe-area-inset-bottom: env(safe-area-inset-bottom, 0);
```

Bottom navigation automatycznie dodaje padding dla safe area.

## 🎬 Transitions

```css
--transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
--transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
--transition-slow: 350ms cubic-bezier(0.4, 0, 0.2, 1);
```

## 📊 Z-Index Scale

```css
--z-index-dropdown: 1000
--z-index-sticky: 1020
--z-index-fixed: 1030          /* Bottom nav */
--z-index-modal-backdrop: 1040
--z-index-modal: 1050
--z-index-popover: 1060
--z-index-tooltip: 1070
--z-index-fab: 1080            /* FAB nad wszystkim */
```

## 🚀 Przykład użycia

### Refaktoryzacja komponentu

**Przed:**
```tsx
<div className="container mt-4">
  <div className="card">
    <div className="card-body">
      <h5>Klient</h5>
      <p>{client.name}</p>
    </div>
  </div>
</div>
```

**Po:**
```tsx
import { Card, CardBody } from './components/ui';

<div className="container">
  <Card>
    <CardBody>
      <h3 style={{ fontSize: 'var(--font-size-lg)' }}>Klient</h3>
      <p style={{ color: 'var(--color-text-secondary)' }}>
        {client.name}
      </p>
    </CardBody>
  </Card>
</div>
```

### Dodanie FAB

```tsx
import { FAB } from './components/ui';
import { FaPlus } from 'react-icons/fa';

function MyComponent() {
  return (
    <>
      <div className="container">
        {/* Zawartość strony */}
      </div>

      {/* FAB dla szybkiej akcji */}
      <FAB onClick={() => navigate('/add')}>
        <FaPlus size={24} />
      </FAB>
    </>
  );
}
```

## 📋 Checklist refaktoryzacji

Podczas refaktoryzacji strony sprawdź:

- [ ] Import design-system.css i components.css w main.tsx
- [ ] Użycie CSS variables zamiast hardcoded kolorów
- [ ] Touch targets min. 44px dla wszystkich przycisków
- [ ] FAB dla głównej akcji na stronie
- [ ] Bottom navigation jest widoczna (ukryta tylko na /login)
- [ ] Komponenty używają nowych UI components (Button, Card, Badge)
- [ ] Dark mode działa poprawnie
- [ ] Safe area insets dla urządzeń z notchem
- [ ] Loading states używają nowego spinnera
- [ ] Empty states używają klasy .empty-state
- [ ] Błędy używają klasy .alert.alert-error

## 🔄 Migracja z Bootstrap

Design system **współistnieje** z Bootstrap - nie trzeba usuwać Bootstrap CSS. Nowe komponenty nadpisują style Bootstrap przez wyższą specyficzność.

Stopniowo migruj komponenty:
1. Najpierw layout (AppShell, BottomNav) ✅
2. Potem pojedyncze strony (Dashboard) ✅
3. W końcu szczegółowe widoki i formularze

## 📚 Dodatkowe zasoby

- **Design tokens**: `src/design-system.css`
- **Komponenty CSS**: `src/components.css`
- **Komponenty React**: `src/components/ui/`
- **Przykład**: `src/components/Dashboard.tsx`

---

**Wersja:** 1.0.0
**Data:** 2025-11-27
**Autor:** Design system dla techników LMS
