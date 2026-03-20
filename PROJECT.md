# StayAutomated CRM — Project Guide

## Stack

- **Frontend**: Vanilla HTML, CSS, JavaScript (no framework, no build step)
- **Backend**: Supabase (Postgres + Realtime + REST API)
- **CDN**: Supabase JS client loaded via `<script>` tag
- **Hosting**: Static files — open `index.html` in a browser

## File Structure

```
├── index.html          # App shell — sidebar, views, modals
├── app.js              # All application logic (CRUD, rendering, events)
├── styles.css          # Full design system (Attio-inspired)
├── supabase-setup.sql  # SQL to create tables, RLS policies, realtime
└── PROJECT.md          # This file
```

## Supabase Configuration

- **URL**: `https://veeipbvmsvugmilokxne.supabase.co`
- **Anon Key**: Set in `app.js` lines 7-8
- **Client**: Initialized at `app.js` line 10 via `window.supabase.createClient()`

### Tables

**deals**
| Column         | Type          | Default              |
|----------------|---------------|----------------------|
| id             | uuid (PK)     | gen_random_uuid()    |
| name           | text NOT NULL  |                      |
| value          | numeric       | 0                    |
| stage          | text NOT NULL  | 'lead'               |
| contact        | text          | ''                   |
| company        | text          | ''                   |
| expected_close | date          | null                 |
| notes          | text          | ''                   |
| priority       | text          | 'medium'             |
| created_at     | timestamptz   | now()                |

**contacts**
| Column     | Type          | Default              |
|------------|---------------|----------------------|
| id         | uuid (PK)     | gen_random_uuid()    |
| first_name | text NOT NULL  |                      |
| last_name  | text NOT NULL  |                      |
| email      | text          | ''                   |
| phone      | text          | ''                   |
| company    | text          | ''                   |
| title      | text          | ''                   |
| notes      | text          | ''                   |
| created_at | timestamptz   | now()                |

Both tables have:
- Row Level Security enabled with open public policies (select/insert/update/delete)
- Realtime enabled via `supabase_realtime` publication

## Architecture

### Views

The app has two views: **Deals** (Kanban board) and **Contacts** (table list).

- Views are `<div class="view">` elements inside `<main>`. Only one has the `active-view` class at a time.
- Sidebar nav items have `data-view="deals"` or `data-view="contacts"` attributes.
- `switchView(viewName)` in `app.js` handles toggling.

### Data Flow Pattern (same for deals and contacts)

1. **Load**: `loadDeals()` / `loadContacts()` — fetches from Supabase, maps to JS objects, calls render
2. **Render**: `render()` / `renderContacts()` — reads the in-memory array, applies search filter, builds DOM
3. **Create/Update/Delete**: optimistic UI update on the in-memory array, then persist to Supabase
4. **Realtime**: `subscribeToChanges()` / `subscribeToContactChanges()` — listens for postgres_changes and updates the in-memory array + re-renders
5. **Seeding**: If a table is empty on first load, sample data is auto-inserted

### DB Mapping

JS uses camelCase, Supabase uses snake_case. Mapping functions:
- `mapFromDb()` / `mapToDb()` — for deals
- `contactFromDb()` / `contactToDb()` — for contacts

### Modals

Each entity has its own modal overlay:
- Deals: `#modalOverlay` with form `#dealForm`
- Contacts: `#contactModalOverlay` with form `#contactForm`

Open with `openDealModal(id)` or `openContactModal(id)`. Pass `null` for new, or a UUID to edit.

### Pipeline Stages (Deals)

Defined in `STAGES` array at top of `app.js`:
```
lead → qualified → proposal → negotiation → closed-won → closed-lost
```

Deals are rendered as cards in a horizontal Kanban board with drag-and-drop between columns.

### Search

Each view has its own search input with a debounced handler (200ms). Search filters the in-memory array and re-renders.

### Keyboard Shortcuts

- `N` — open new deal/contact modal (depending on current view)
- `Escape` — close any open modal

## How to Add a New View

1. **SQL**: Add a new table in `supabase-setup.sql` with RLS policies and realtime
2. **HTML** (`index.html`):
   - Add a nav item in `.sidebar-nav` with `data-view="yourview"`
   - Add a `<div id="yourView" class="view">` inside `<main>` with its own topbar and content area
   - Add a modal overlay for the entity form
3. **CSS** (`styles.css`): Add styles for the new view's content area
4. **JS** (`app.js`):
   - Add `fromDb()` / `toDb()` mapping functions
   - Add `load`, `create`, `update`, `delete` async functions hitting Supabase
   - Add a render function
   - Add modal open/close/save/delete functions
   - Add a realtime subscription
   - Wire up event listeners in the `DOMContentLoaded` handler
   - Add the view to `switchView()`

## Design Conventions

- Colors and spacing use CSS custom properties defined in `:root` (top of `styles.css`)
- Primary color: `#6366f1` (indigo)
- Font: system font stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto`)
- Border radius: `8px` (standard), `12px` (large/cards)
- All interactive elements have `150ms ease` transitions
- Toast notifications via `showToast(message, type)` — types: `'info'`, `'error'`
- HTML is escaped via `escapeHtml()` before rendering user content to prevent XSS
