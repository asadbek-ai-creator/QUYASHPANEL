# Mock Data Guide for Frontend Development

This guide explains how to use the `MOCK_DATA.jsonl` file for frontend development before connecting to the real backend.

## File Structure

The `MOCK_DATA.jsonl` file contains one JSON object per line. Each object represents an API endpoint with:

- `endpoint`: Human-readable endpoint description
- `method`: HTTP method (GET, POST, PATCH, DELETE)
- `path`: URL path pattern
- `request`: Sample request body (for POST/PATCH methods)
- `response`: Sample response body
- `roleContext`: (optional) Specifies role-specific responses
- `error`: (optional) Indicates error response examples

## Usage Options

### Option 1: Mock Service Worker (MSW) - Recommended

MSW intercepts network requests at the service worker level and returns mock responses.

#### Installation

```bash
npm install msw --save-dev
```

#### Setup

1. Create a handlers file (`src/mocks/handlers.ts`):

```typescript
import { http, HttpResponse } from 'msw';
import mockData from '../../MOCK_DATA.jsonl?raw';

// Parse JSONL file
const endpoints = mockData
  .trim()
  .split('\n')
  .map(line => JSON.parse(line))
  .filter(e => !e.error); // Exclude error examples

// Generate handlers
export const handlers = endpoints.map(endpoint => {
  const method = endpoint.method.toLowerCase();
  const path = `http://localhost:3000/api${endpoint.path.replace(/:(\w+)/g, ':$1')}`;

  return http[method](path, () => {
    return HttpResponse.json(endpoint.response);
  });
});
```

2. Create browser setup (`src/mocks/browser.ts`):

```typescript
import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);
```

3. Initialize in your app entry point (`src/main.tsx`):

```typescript
async function enableMocking() {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  const { worker } = await import('./mocks/browser');
  return worker.start({
    onUnhandledRequest: 'bypass',
  });
}

enableMocking().then(() => {
  // Render your app
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
```

### Option 2: JSON Server

JSON Server provides a full fake REST API with zero coding.

#### Installation

```bash
npm install -g json-server
```

#### Setup

1. Convert JSONL to JSON database file:

```javascript
// convert-mock-data.js
const fs = require('fs');

const jsonl = fs.readFileSync('MOCK_DATA.jsonl', 'utf8');
const lines = jsonl.trim().split('\n');
const endpoints = lines.map(line => JSON.parse(line));

// Extract collections from mock data
const db = {
  users: [],
  projects: [],
  batches: [],
  deliveries: [],
  expenses: [],
  supplyOrders: [],
  alerts: [],
  cashOperations: [],
  suppliers: [],
  materialRequests: [],
};

// Extract users
const usersEndpoint = endpoints.find(e => e.path === '/users');
if (usersEndpoint) {
  db.users = usersEndpoint.response.data;
}

// Extract projects
const projectsEndpoint = endpoints.find(e => e.path === '/projects' && e.method === 'GET');
if (projectsEndpoint) {
  db.projects = projectsEndpoint.response.data.projects;
}

// Extract batches
const batchesEndpoint = endpoints.find(e => e.path === '/warehouse/batches' && e.method === 'GET');
if (batchesEndpoint) {
  db.batches = batchesEndpoint.response.data;
}

// ... extract other collections similarly

fs.writeFileSync('db.json', JSON.stringify(db, null, 2));
console.log('Created db.json');
```

2. Run JSON Server:

```bash
json-server --watch db.json --port 3001
```

### Option 3: Mirage JS

Mirage JS is an API mocking library that runs in the browser.

#### Installation

```bash
npm install miragejs --save-dev
```

#### Setup

```typescript
// src/mocks/server.ts
import { createServer, Response } from 'miragejs';
import mockData from '../../MOCK_DATA.jsonl?raw';

const endpoints = mockData
  .trim()
  .split('\n')
  .map(line => JSON.parse(line));

export function makeServer({ environment = 'development' } = {}) {
  return createServer({
    environment,

    routes() {
      this.urlPrefix = 'http://localhost:3000';
      this.namespace = '/api';

      // Dynamic route generation
      endpoints.forEach(endpoint => {
        const method = endpoint.method.toLowerCase();
        const path = endpoint.path.replace(/:(\w+)/g, ':$1');

        this[method](path, () => {
          return endpoint.response;
        });
      });

      // Passthrough for non-mocked routes
      this.passthrough();
    },
  });
}
```

### Option 4: Custom Fetch Wrapper

Create a simple wrapper that returns mock data during development.

```typescript
// src/api/mockFetch.ts
import mockData from '../../MOCK_DATA.jsonl?raw';

const endpoints = mockData
  .trim()
  .split('\n')
  .map(line => JSON.parse(line));

function matchEndpoint(method: string, path: string) {
  return endpoints.find(e => {
    if (e.method !== method) return false;

    // Convert path pattern to regex
    const pattern = e.path.replace(/:(\w+)/g, '[^/]+');
    const regex = new RegExp(`^${pattern}$`);
    return regex.test(path);
  });
}

export async function mockFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const method = options.method || 'GET';
  const path = new URL(url).pathname.replace('/api', '');

  const endpoint = matchEndpoint(method, path);

  if (endpoint) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));

    return new Response(JSON.stringify(endpoint.response), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Fallback to real fetch
  return fetch(url, options);
}
```

## Test Credentials

Use these credentials to test different user roles:

| Role | Email | Password |
|------|-------|----------|
| Founder | founder@solar.uz | password123 |
| Director | director@solar.uz | password123 |
| Sales | sales@solar.uz | password123 |
| Warehouse | warehouse@solar.uz | password123 |
| Procurement | procurement@solar.uz | password123 |
| Logistics | logistics@solar.uz | password123 |
| Cash | cash@solar.uz | password123 |
| Brigadier | brigadier@solar.uz | password123 |
| Accounting | accounting@solar.uz | password123 |

## Sample IDs Reference

Use these IDs when testing API calls:

### Projects
- `prj_001` - Tashkent City Solar Installation (in_process)
- `prj_002` - Samarkand Hotel Solar System (contract_signed)
- `prj_003` - Bukhara Residential Complex (preparation)
- `prj_004` - Fergana Factory Installation (waiting)
- `prj_005` - Namangan School Solar Project (completed)

### Users
- `usr_founder_001` - Founder
- `usr_director_001` - Director
- `usr_sales_001` - Sales
- `usr_warehouse_001` - Warehouse
- `usr_procurement_001` - Procurement
- `usr_logistics_001` - Logistics
- `usr_cash_001` - Cash
- `usr_brigadier_001` - Brigadier
- `usr_accounting_001` - Accounting

### Warehouse Batches
- `batch_001` - BATCH-2024-0001 (arrived)
- `batch_002` - BATCH-2024-0002 (planned)

### Suppliers
- `sup_001` - China Solar Tech Co.
- `sup_002` - Korea Battery Systems
- `sup_003` - German Solar Equipment GmbH

### Supply Orders
- `so_001` - SO-2024-0001 (in_transit)
- `so_002` - SO-2024-0002 (confirmed)
- `so_003` - SO-2024-0003 (pending_approval)

### Deliveries
- `del_001` - Delivered
- `del_002` - Gave (awaiting confirmation)
- `del_003` - In transit

### Expenses
- `exp_001` - Closed (with proof)
- `exp_002` - Approved (awaiting proof)
- `exp_003` - Cash issued (proof overdue)
- `exp_004` - Pending

## Switching to Real Backend

When ready to connect to the real backend:

1. Remove or disable the mock setup
2. Update the API base URL to point to the real backend
3. Test all endpoints with real authentication

```typescript
// src/api/config.ts
export const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? 'https://api.solarplatform.uz'
  : 'http://localhost:3000/api';
```

## Response Format

All API responses follow this format:

### Success Response
```json
{
  "success": true,
  "data": { /* response data */ },
  "message": "Optional success message"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "details": [ /* optional validation errors */ ]
  }
}
```

## Notes

- Mock data includes realistic Uzbek names and addresses
- All monetary values are in Uzbek Som (UZS) for local transactions
- Supply order costs are in USD
- Dates are in ISO 8601 format
- UUIDs in mock data are simplified for readability (e.g., `prj_001` instead of actual UUIDs)
