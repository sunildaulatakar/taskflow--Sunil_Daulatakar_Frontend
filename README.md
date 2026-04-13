# TaskFlow - Frontend

A modern, responsive task management application built with **React**, **TypeScript**, and **Tailwind CSS**. This is a frontend-only implementation using a mock API (json-server) for development and testing.

## Architecture Decisions

### Tech Stack Choices
- **React 19** + **TypeScript**: Type-safe component development with modern React features
- **React Router 7**: Client-side routing for seamless navigation
- **Tailwind CSS**: Utility-first styling for responsive, consistent UI
- **Prime React**: Professional UI component library with built-in accessibility
- **Axios**: HTTP client with interceptors for automatic auth header injection
- **json-server**: Mock API for development; easily replaceable with real backend
- **date-fns**: Lightweight date formatting (used in task cards)

### Key Architectural Patterns

#### 1. **Auth Context + Custom Hook**
```
AuthProvider (wraps entire app)
  ↓
useAuth() hook
  ↓
- Automatic localStorage persistence
- JWT token management
- Centralized auth logic
```

**Why**: Single source of truth for auth state. Avoids prop drilling. Automatic redirect on 401.

#### 2. **Protected Routes with Loading State**
```
ProtectedRoute → checks useAuth() → redirects to /login if no user
```

**Why**: Prevents flash of wrong content. Graceful fallback during hydration. Respects back-button.

#### 3. **Axios Interceptors**
- Request: Auto-inject `Authorization: Bearer {token}`
- Response: Catch 401 → logout + redirect to /login

**Why**: One place to manage auth flow. No repeated token logic in components.

#### 4. **Component Separation**
- **Pages** (`/pages`): Route-level containers with full state
- **Components** (`/components`): Reusable UI units (Navbar, TaskCard, TaskModal)

**Why**: Clear responsibilities. Easier to test. Reusable components.

#### 5. **Form Validation Pattern**
- Client-side validation on submit + on blur
- Error state per field
- Clear error messages

**Why**: Better UX (instant feedback). Reduces server round-trips for obvious mistakes.

### Intentional Tradeoffs

| Tradeoff | Choice | Reason |
|----------|--------|--------|
| **State management** | useState + Context | Sufficient for this scope. Redux/Zustand overkill for 3 pages. |
| **Mock API** | json-server | Faster iteration. Easy to replace with real backend. No backend setup needed. |
| **UI Library** | Prime React | Rich components, consistent design. Could use shadcn/ui for smaller bundle. |
| **Date formatting** | date-fns | Tree-shakeable. Moment.js is too large. |
| **Real-time updates** | ❌ Not included | Scope constraint. Could add with WebSocket. |
| **Pagination** |  Small dataset for demo. Easy to add with useSearchParams. |


---

## Running Locally

### Prerequisites
- **Node.js** 16+ (check with `node --version`)
- **npm** or **yarn**

### Setup & Start

```bash
# 1. Clone the repository
git clone https://github.com/your-name/taskflow-sunil_Daulatakar-frontend
cd taskflow-sunil_Daulatakar-frontend

# 2. Install dependencies
npm install

# 3. Copy environment file
cp .env.example .env

# 4. Start the mock API (json-server) in a separate terminal
npm run server

# 5. In another terminal, start the dev server
npm run dev

# App is now running at http://localhost:5173
# API is mocked at http://localhost:4000
```

### Build for Production

```bash
npm run build
npm run preview  # Test production build locally
```

---

## Test Credentials

Use these to log in immediately without registering:

```
Email:    test@example.com
Password: password123
```

Also available:
```
Email:    jane@example.com
Password: secret123
```

Both accounts have access to projects and tasks in the seed data.

---

## API Reference

The app communicates with a mock API at `http://localhost:4000`. All endpoints follow RESTful conventions.

### Auth Endpoints

#### POST /auth/register
```json
// Request
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secretpassword"
}

// Response 201
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

#### POST /auth/login
```json
// Request
{
  "email": "test@example.com",
  "password": "password123"
}

// Response 200
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "name": "Test User",
    "email": "test@example.com"
  }
}
```

### Projects Endpoints

#### GET /projects
Returns projects accessible to the current user.

```json
// Response 200
{
  "projects": [
    {
      "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "name": "Website Redesign",
      "description": "Q2 project",
      "owner_id": "550e8400-e29b-41d4-a716-446655440001",
      "created_at": "2026-04-01T10:00:00Z"
    }
  ]
}
```

#### POST /projects
Create a new project (authenticated).

```json
// Request
{
  "name": "New Project",
  "description": "Optional description"
}

// Response 201
{
  "id": "uuid",
  "name": "New Project",
  "description": "Optional description",
  "owner_id": "current-user-id",
  "created_at": "2026-04-09T10:00:00Z"
}
```

#### GET /projects/:id
Get project details with all its tasks.

```json
// Response 200
{
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "name": "Website Redesign",
  "description": "Q2 project",
  "owner_id": "550e8400-e29b-41d4-a716-446655440001",
  "created_at": "2026-04-01T10:00:00Z",
  "tasks": [
    {
      "id": "10000000-0000-0000-0000-000000000001",
      "title": "Design homepage",
      "description": "Create Figma mockup",
      "status": "in_progress",
      "priority": "high",
      "project_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "assignee_id": "550e8400-e29b-41d4-a716-446655440001",
      "due_date": "2026-04-15",
      "created_at": "2026-04-01T11:00:00Z",
      "updated_at": "2026-04-10T14:00:00Z"
    }
  ]
}
```

#### PATCH /projects/:id
Update project (owner only).

```json
// Request
{
  "name": "Updated Name",
  "description": "Updated description"
}

// Response 200 — Returns updated project object
```

#### DELETE /projects/:id
Delete project and all tasks (owner only).

```
// Response 204 No Content
```

### Tasks Endpoints

#### GET /projects/:id/tasks
List tasks with optional filtering.

```
// Query parameters
?status=todo       // Filter by status: todo, in_progress, done
?assignee=uuid     // Filter by assignee ID

// Response 200
{
  "tasks": [
    {
      "id": "10000000-0000-0000-0000-000000000001",
      "title": "Design homepage",
      ...
    }
  ]
}
```

#### POST /projects/:id/tasks
Create a new task in a project.

```json
// Request
{
  "title": "Implement login",
  "description": "Add JWT authentication",
  "priority": "high",
  "status": "todo",
  "assignee_id": "uuid",
  "due_date": "2026-04-20"
}

// Response 201 — Returns created task object
```

#### PATCH /tasks/:id
Update task (all fields optional).

```json
// Request
{
  "title": "Updated title",
  "status": "done",
  "priority": "low",
  "assignee_id": "new-uuid",
  "due_date": "2026-04-25"
}

// Response 200 — Returns updated task object
```

#### DELETE /tasks/:id
Delete a task.

```
// Response 204 No Content
```

---

## What You'd Do With More Time

### Short-term Improvements (1-2 weeks)
1. **Real Backend Integration**
   - Replace json-server with actual Go backend
   - Add proper JWT validation
   - Implement database persistence

2. **Enhanced UX**
   - Optimistic UI updates with proper rollback
   - Toast notifications for all actions
   - Skeleton loaders during fetch
   - Keyboard shortcuts (Cmd+K for quick search)

3. **Advanced Filtering**
   - Multi-select status/priority filters
   - Search bar for task titles
   - Date range filtering (due_date)
   - Assignee filtering with user list



### Medium-term (3-4 weeks)
1. **Performance**
   - Code-split pages with React.lazy()
   - Memoize expensive components with useMemo
   - Virtual scrolling for large task lists
   - Service Worker for offline functionality

2. **Analytics**
   - Task completion stats
   - Time tracking per task
   - Burndown charts
   - Team velocity metrics


## Key Files & Responsibilities

```
src/
├── App.tsx                      # Router setup, auth wrapping
├── api/
│   ├── axios.ts                # HTTP client + interceptors
│   └── authContext.tsx          # Auth state management
├── pages/
│   ├── Login.tsx               # Login form + validation
│   ├── Register.tsx            # Registration form
│   ├── Projects.tsx            # Projects list + create modal
│   └── ProjectDetail.tsx       # Tasks display + filtering
├── components/
│   ├── Navbar.tsx              # Nav bar (logged-in user)
│   ├── TaskCard.tsx            # Task display component
│   └── TaskModal.tsx           # Task create/edit form
├── routes/
│   └── ProtectedRoute.tsx      # Auth guard for routes
├── types/
│   └── index.ts                # TypeScript interfaces
├── index.css                   # Global styles
└── main.tsx                    # React entry point
```

---

## Development Notes

### Why no Redux/Zustand?
- This app has minimal shared state
- Auth context + useState sufficient for 3 pages
- Props passing is explicit and traceable
- Hooks are easier to debug than middleware

### Why Prime React?
- Production-ready accessible components
- Consistent theming system
- No CSS framework conflicts with Tailwind
- Complete: buttons, modals, dropdowns, etc.

### How to extend with real backend?
1. Change `VITE_API_BASE_URL` to your server
2. Auth context will work unchanged (same POST/PATCH/DELETE pattern)
3. No code changes to forms or components needed

### Responsive Design
- Mobile-first approach using Tailwind breakpoints
- Tested at 375px (iPhone SE), 768px (tablet), 1280px (desktop)
- Grid layout: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`

---

## Dependencies Explained

| Package | Why | Size | Replaceability |
|---------|-----|------|-----------------|
| React 19 | UI framework | ~40KB | ✅ Could use Vue, but ecosystem best here |
| TypeScript | Type safety | ~50KB (dev only) | ✅ Could remove, loses safety |
| Tailwind CSS | Utility styling | ~100KB | ✅ Could use CSS-in-JS, but build time matters |
| Prime React | UI components | ~350KB | ⚠️ Could use shadcn/ui (lighter) or Bootstrap |
| Axios | HTTP client | ~40KB | ✅ Could use fetch, but interceptors help |
| React Router 7 | SPA routing | ~40KB | ✅ Could use TanStack Router, but this is standard |
| date-fns | Date utils | ~13KB | ✅ Lightweight, Day.js is smaller alternative |
| json-server | Mock API | ~200KB (dev only) | ✅ MSW is modern alternative, but setup heavier |

---

## Troubleshooting

### "Network Error" when creating/updating tasks
- Ensure `npm run server` is running on port 4000
- Check that API_BASE_URL in .env is `http://localhost:4000`
- Look at browser DevTools Network tab

### "Unauthorized" error
- Check that token is in localStorage (DevTools → Application → Local Storage)
- Try logging out and back in
- Verify test credentials work

### Build fails with TypeScript errors
```bash
npm run build -- --mode development  # See full errors
```

### Port 5173 already in use
```bash
# Use different port
npm run dev -- --port 3000
```

---

## License

This is a demo project for evaluation purposes.

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
