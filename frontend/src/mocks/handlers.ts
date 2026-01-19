import { http, HttpResponse } from 'msw';

// Mock user data from MOCK_DATA.jsonl
const users = [
  {
    id: 'usr_founder_001',
    email: 'founder@solar.uz',
    password: 'password123',
    firstName: 'Akmal',
    lastName: 'Rahimov',
    role: 'founder',
    phone: '+998901234567',
    isActive: true,
    createdAt: '2024-01-15T10:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_founder_token',
  },
  {
    id: 'usr_director_001',
    email: 'director@solar.uz',
    password: 'password123',
    firstName: 'Bobur',
    lastName: 'Karimov',
    role: 'director',
    phone: '+998901234568',
    isActive: true,
    createdAt: '2024-01-15T10:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_director_token',
  },
  {
    id: 'usr_sales_001',
    email: 'sales@solar.uz',
    password: 'password123',
    firstName: 'Sardor',
    lastName: 'Alimov',
    role: 'sales',
    phone: '+998901234569',
    isActive: true,
    createdAt: '2024-01-16T09:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_sales_token',
  },
  {
    id: 'usr_warehouse_001',
    email: 'warehouse@solar.uz',
    password: 'password123',
    firstName: 'Javlon',
    lastName: 'Toshmatov',
    role: 'warehouse',
    phone: '+998901234570',
    isActive: true,
    createdAt: '2024-01-16T09:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_warehouse_token',
  },
  {
    id: 'usr_procurement_001',
    email: 'procurement@solar.uz',
    password: 'password123',
    firstName: 'Dilshod',
    lastName: 'Nazarov',
    role: 'procurement',
    phone: '+998901234571',
    isActive: true,
    createdAt: '2024-01-16T09:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_procurement_token',
  },
  {
    id: 'usr_logistics_001',
    email: 'logistics@solar.uz',
    password: 'password123',
    firstName: 'Umid',
    lastName: 'Saidov',
    role: 'logistics',
    phone: '+998901234572',
    isActive: true,
    createdAt: '2024-01-16T09:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_logistics_token',
  },
  {
    id: 'usr_cash_001',
    email: 'cash@solar.uz',
    password: 'password123',
    firstName: 'Nodira',
    lastName: 'Yusupova',
    role: 'cash',
    phone: '+998901234573',
    isActive: true,
    createdAt: '2024-01-16T09:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_cash_token',
  },
  {
    id: 'usr_brigadier_001',
    email: 'brigadier@solar.uz',
    password: 'password123',
    firstName: 'Temur',
    lastName: 'Ergashev',
    role: 'brigadier',
    phone: '+998901234574',
    isActive: true,
    createdAt: '2024-01-16T09:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_brigadier_token',
  },
  {
    id: 'usr_accounting_001',
    email: 'accounting@solar.uz',
    password: 'password123',
    firstName: 'Malika',
    lastName: 'Abdullayeva',
    role: 'accounting',
    phone: '+998901234575',
    isActive: true,
    createdAt: '2024-01-16T09:00:00.000Z',
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_accounting_token',
  },
];

// Store current user for /auth/me endpoint
let currentUser: typeof users[0] | null = null;

export const authHandlers = [
  // POST /auth/login
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json() as { email: string; password: string };
    const { email, password } = body;

    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password',
          },
        },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            code: 'ACCOUNT_DISABLED',
            message: 'Account is disabled',
          },
        },
        { status: 403 }
      );
    }

    // Store current user for /auth/me
    currentUser = user;

    const { password: _, accessToken, ...userData } = user;

    return HttpResponse.json({
      success: true,
      data: {
        user: userData,
        accessToken,
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock_refresh_token',
      },
      message: 'Login successful',
    });
  }),

  // GET /auth/me
  http.get('/api/auth/me', ({ request }) => {
    const authHeader = request.headers.get('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        },
        { status: 401 }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const user = users.find(u => u.accessToken === token) || currentUser;

    if (!user) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Invalid or expired token',
          },
        },
        { status: 401 }
      );
    }

    const { password: _, accessToken: __, ...userData } = user;

    return HttpResponse.json({
      success: true,
      data: userData,
    });
  }),

  // POST /auth/refresh
  http.post('/api/auth/refresh', async ({ request }) => {
    const body = await request.json() as { refreshToken: string };
    const { refreshToken } = body;

    if (!refreshToken) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Refresh token is required',
          },
        },
        { status: 400 }
      );
    }

    // In mock, we accept any refresh token
    return HttpResponse.json({
      success: true,
      data: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.new_mock_token',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.new_mock_refresh_token',
      },
      message: 'Token refreshed successfully',
    });
  }),

  // POST /auth/logout
  http.post('/api/auth/logout', () => {
    currentUser = null;

    return HttpResponse.json({
      success: true,
      message: 'Logged out successfully',
    });
  }),
];

export const handlers = [...authHandlers];
