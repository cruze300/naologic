# Naologic Timeline

An Angular-based timeline UI for managing manufacturing work orders with zoomable Day/Week/Month views, status-based styling, and a slide-out create/edit panel.

## Prerequisites
- Node.js (LTS recommended)
- npm (bundled with Node.js)

## Install
```bash
npm install
```

## Run The App
```bash
npm start
```

## Run The Mock API
In a separate terminal:
```bash
npm run mock:api
```

The mock API listens on `http://localhost:3001`.

## Port Notes
If you need to change the mock API port:
- Update the port in `mock-api/server.js`.
- Update the client URL in `src/app/services/work-orders.service.ts` (`apiUrl`).

## Data Source
The app loads and saves work-order data through the mock API. When the mock API is not running, the app falls back to `public/data/work-orders.json` for read-only data.

## Dependencies
Runtime:
- `@angular/animations`
- `@angular/common`
- `@angular/compiler`
- `@angular/core`
- `@angular/forms`
- `@angular/platform-browser`
- `@angular/router`
- `@ng-bootstrap/ng-bootstrap`
- `@ng-select/ng-select`
- `rxjs`
- `tslib`

Dev:
- `@angular/build`
- `@angular/cli`
- `@angular/compiler-cli`
- `autoprefixer`
- `jsdom`
- `postcss`
- `tailwindcss`
- `typescript`
- `vitest`
