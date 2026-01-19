/**
 * Mock API Service
 * Simulates API responses using MOCK_DATA.jsonl for development
 */

// Type definitions
interface MockEndpoint {
  endpoint: string;
  method: string;
  path: string;
  request?: Record<string, unknown>;
  response: Record<string, unknown>;
  error?: boolean;
}

interface AxiosLikeResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  config: AxiosLikeRequestConfig;
}

interface AxiosLikeRequestConfig {
  url?: string;
  method?: string;
  baseURL?: string;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  data?: unknown;
  timeout?: number;
}

interface AxiosLikeError extends Error {
  config: AxiosLikeRequestConfig;
  response?: AxiosLikeResponse;
  isAxiosError: boolean;
}

// In-memory storage for parsed endpoints
let mockEndpoints: MockEndpoint[] = [];
let isInitialized = false;

/**
 * Parse JSONL content into an array of MockEndpoint objects
 */
export function parseJSONL(jsonlContent: string): MockEndpoint[] {
  const lines = jsonlContent.trim().split('\n');
  const endpoints: MockEndpoint[] = [];

  for (const line of lines) {
    if (line.trim()) {
      try {
        const parsed = JSON.parse(line) as MockEndpoint;
        endpoints.push(parsed);
      } catch (error) {
        console.warn('Failed to parse JSONL line:', line, error);
      }
    }
  }

  return endpoints;
}

/**
 * Extract path template from endpoint field
 * e.g., "GET /projects/:id" -> "/projects/:id"
 * e.g., "GET /projects (filtered by status)" -> "/projects"
 */
function extractPathTemplate(endpoint: string): string {
  // Remove method prefix and any parenthetical descriptions
  const withoutMethod = endpoint.replace(/^(GET|POST|PUT|PATCH|DELETE)\s+/, '');
  const withoutDescription = withoutMethod.replace(/\s+\(.*\)$/, '');
  return withoutDescription.trim();
}

/**
 * Convert a path template to a regex pattern
 * e.g., "/projects/:id" -> /^\/projects\/([^/]+)$/
 */
function pathTemplateToRegex(template: string): RegExp {
  // Remove query string from template for matching
  const pathOnly = template.split('?')[0];

  // Escape special regex characters except for :param patterns
  const escaped = pathOnly.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Replace :param patterns with capture groups
  const pattern = escaped.replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, '([^/]+)');

  return new RegExp(`^${pattern}$`);
}

/**
 * Check if a URL matches a path template
 */
function matchPath(template: string, url: string): boolean {
  const regex = pathTemplateToRegex(template);
  // Extract path without query string for matching
  const pathOnly = url.split('?')[0];
  return regex.test(pathOnly);
}

/**
 * Extract query parameters from URL
 */
function extractQueryParams(url: string): Record<string, string> {
  const queryString = url.split('?')[1];
  if (!queryString) return {};

  const params: Record<string, string> = {};
  const searchParams = new URLSearchParams(queryString);
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

/**
 * Check if two paths match, considering:
 * 1. Exact match
 * 2. Dynamic parameter match (e.g., /projects/:id matches /projects/prj_001)
 * 3. Query parameter match
 */
function pathsMatch(templatePath: string, actualPath: string, requestUrl: string): boolean {
  // First, try exact match (useful for paths with query params in mock data)
  if (templatePath === requestUrl) {
    return true;
  }

  // Get path without query string
  const requestPathOnly = requestUrl.split('?')[0];
  const templatePathOnly = templatePath.split('?')[0];

  // Try exact path match (without query strings)
  if (templatePathOnly === requestPathOnly) {
    return true;
  }

  // Check if the actual path from mock data matches the request
  // This handles cases where the mock has /projects/prj_001 and we request /projects/prj_001
  const actualPathOnly = actualPath.split('?')[0];
  if (actualPathOnly === requestPathOnly) {
    return true;
  }

  return false;
}

/**
 * Find a matching endpoint from the mock data
 */
function findMatchingEndpoint(
  method: string,
  url: string,
  requestBody?: unknown
): MockEndpoint | undefined {
  const normalizedMethod = method.toUpperCase();
  const urlPath = url.split('?')[0];
  const urlQuery = extractQueryParams(url);

  // First pass: Look for exact matches (including query params)
  for (const endpoint of mockEndpoints) {
    if (endpoint.method.toUpperCase() !== normalizedMethod) continue;

    // Skip error responses in normal matching
    if (endpoint.error) continue;

    // Check if the actual path matches exactly
    if (endpoint.path === url || endpoint.path.split('?')[0] === urlPath) {
      // If mock has query params, check they match
      const mockQuery = extractQueryParams(endpoint.path);
      const mockHasQuery = Object.keys(mockQuery).length > 0;
      const requestHasQuery = Object.keys(urlQuery).length > 0;

      // If both have query params, they should match
      if (mockHasQuery && requestHasQuery) {
        const queryMatches = Object.entries(mockQuery).every(
          ([key, value]) => urlQuery[key] === value
        );
        if (queryMatches) return endpoint;
      } else if (!mockHasQuery && !requestHasQuery) {
        return endpoint;
      } else if (!mockHasQuery) {
        // Mock has no query, request has query - still match
        return endpoint;
      }
    }
  }

  // Second pass: Look for template matches with dynamic parameters
  for (const endpoint of mockEndpoints) {
    if (endpoint.method.toUpperCase() !== normalizedMethod) continue;
    if (endpoint.error) continue;

    const template = extractPathTemplate(endpoint.endpoint);

    // Skip if template doesn't have dynamic params
    if (!template.includes(':')) continue;

    if (matchPath(template, url)) {
      return endpoint;
    }
  }

  // Third pass: If still no match, try broader matching
  for (const endpoint of mockEndpoints) {
    if (endpoint.method.toUpperCase() !== normalizedMethod) continue;
    if (endpoint.error) continue;

    const template = extractPathTemplate(endpoint.endpoint);
    const templatePath = template.split('?')[0];

    // Check if template path pattern matches URL path
    if (matchPath(templatePath, urlPath)) {
      return endpoint;
    }
  }

  return undefined;
}

/**
 * Create an Axios-like error
 */
function createAxiosError(
  message: string,
  config: AxiosLikeRequestConfig,
  response?: AxiosLikeResponse
): AxiosLikeError {
  const error = new Error(message) as AxiosLikeError;
  error.config = config;
  error.response = response;
  error.isAxiosError = true;
  return error;
}

/**
 * Simulate network delay
 */
function simulateDelay(ms: number = 100): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Initialize the mock service with JSONL content
 */
export async function initializeMockService(jsonlContent: string): Promise<void> {
  mockEndpoints = parseJSONL(jsonlContent);
  isInitialized = true;
  console.log(`Mock service initialized with ${mockEndpoints.length} endpoints`);
}

/**
 * Initialize by fetching the JSONL file
 */
export async function initializeMockServiceFromUrl(url: string = '/MOCK_DATA.jsonl'): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch mock data: ${response.statusText}`);
    }
    const content = await response.text();
    await initializeMockService(content);
  } catch (error) {
    console.error('Failed to initialize mock service:', error);
    throw error;
  }
}

/**
 * Mock fetch function that simulates Axios-like requests
 */
export async function mockFetch<T = unknown>(
  url: string,
  method: string = 'GET',
  config: Partial<AxiosLikeRequestConfig> = {}
): Promise<AxiosLikeResponse<T>> {
  if (!isInitialized) {
    throw new Error('Mock service not initialized. Call initializeMockService() first.');
  }

  // Simulate network delay
  await simulateDelay(50 + Math.random() * 100);

  const fullConfig: AxiosLikeRequestConfig = {
    url,
    method: method.toUpperCase(),
    ...config,
  };

  // Build full URL with base URL if provided
  let fullUrl = url;
  if (config.baseURL && !url.startsWith('http')) {
    fullUrl = `${config.baseURL.replace(/\/$/, '')}/${url.replace(/^\//, '')}`;
  }

  // Add query params to URL if provided
  if (config.params) {
    const queryString = new URLSearchParams(
      Object.entries(config.params).map(([k, v]) => [k, String(v)])
    ).toString();
    fullUrl = queryString ? `${fullUrl}?${queryString}` : fullUrl;
  }

  // Find matching endpoint
  const endpoint = findMatchingEndpoint(method, fullUrl, config.data);

  if (!endpoint) {
    // Return 404 if no matching endpoint found
    const response: AxiosLikeResponse = {
      data: {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `No mock endpoint found for ${method.toUpperCase()} ${fullUrl}`,
        },
      },
      status: 404,
      statusText: 'Not Found',
      headers: { 'content-type': 'application/json' },
      config: fullConfig,
    };
    throw createAxiosError('Request failed with status code 404', fullConfig, response);
  }

  // Determine status code from response
  let status = 200;
  let statusText = 'OK';

  if (endpoint.error) {
    const errorCode = (endpoint.response as any)?.error?.code;
    switch (errorCode) {
      case 'UNAUTHORIZED':
        status = 401;
        statusText = 'Unauthorized';
        break;
      case 'FORBIDDEN':
        status = 403;
        statusText = 'Forbidden';
        break;
      case 'NOT_FOUND':
        status = 404;
        statusText = 'Not Found';
        break;
      case 'BAD_REQUEST':
        status = 400;
        statusText = 'Bad Request';
        break;
      case 'VALIDATION_ERROR':
        status = 422;
        statusText = 'Unprocessable Entity';
        break;
      default:
        status = 500;
        statusText = 'Internal Server Error';
    }
  } else if (method.toUpperCase() === 'POST') {
    status = 201;
    statusText = 'Created';
  }

  const response: AxiosLikeResponse<T> = {
    data: endpoint.response as T,
    status,
    statusText,
    headers: {
      'content-type': 'application/json',
      'x-mock-endpoint': endpoint.endpoint,
    },
    config: fullConfig,
  };

  // For error responses, throw an error like Axios does
  if (status >= 400) {
    throw createAxiosError(`Request failed with status code ${status}`, fullConfig, response);
  }

  return response;
}

/**
 * Axios-like API instance for making mock requests
 */
export const api = {
  defaults: {
    baseURL: '/api',
    headers: {
      common: {
        'Content-Type': 'application/json',
      },
    },
  },

  async request<T = unknown>(config: AxiosLikeRequestConfig): Promise<AxiosLikeResponse<T>> {
    const method = config.method || 'GET';
    const url = config.url || '';
    return mockFetch<T>(url, method, {
      ...config,
      baseURL: config.baseURL || this.defaults.baseURL,
    });
  },

  async get<T = unknown>(
    url: string,
    config?: Partial<AxiosLikeRequestConfig>
  ): Promise<AxiosLikeResponse<T>> {
    return this.request<T>({ ...config, url, method: 'GET' });
  },

  async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: Partial<AxiosLikeRequestConfig>
  ): Promise<AxiosLikeResponse<T>> {
    return this.request<T>({ ...config, url, method: 'POST', data });
  },

  async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: Partial<AxiosLikeRequestConfig>
  ): Promise<AxiosLikeResponse<T>> {
    return this.request<T>({ ...config, url, method: 'PUT', data });
  },

  async patch<T = unknown>(
    url: string,
    data?: unknown,
    config?: Partial<AxiosLikeRequestConfig>
  ): Promise<AxiosLikeResponse<T>> {
    return this.request<T>({ ...config, url, method: 'PATCH', data });
  },

  async delete<T = unknown>(
    url: string,
    config?: Partial<AxiosLikeRequestConfig>
  ): Promise<AxiosLikeResponse<T>> {
    return this.request<T>({ ...config, url, method: 'DELETE' });
  },

  // Interceptors (stub implementation for compatibility)
  interceptors: {
    request: {
      use: (onFulfilled?: (config: AxiosLikeRequestConfig) => AxiosLikeRequestConfig) => {
        console.log('Mock: Request interceptor registered');
        return 0;
      },
      eject: (id: number) => {
        console.log('Mock: Request interceptor ejected');
      },
    },
    response: {
      use: (
        onFulfilled?: (response: AxiosLikeResponse) => AxiosLikeResponse,
        onRejected?: (error: AxiosLikeError) => unknown
      ) => {
        console.log('Mock: Response interceptor registered');
        return 0;
      },
      eject: (id: number) => {
        console.log('Mock: Response interceptor ejected');
      },
    },
  },
};

/**
 * Get all loaded mock endpoints (useful for debugging)
 */
export function getMockEndpoints(): MockEndpoint[] {
  return [...mockEndpoints];
}

/**
 * Check if the mock service is initialized
 */
export function isMockServiceInitialized(): boolean {
  return isInitialized;
}

/**
 * Reset the mock service (useful for testing)
 */
export function resetMockService(): void {
  mockEndpoints = [];
  isInitialized = false;
}

// Export types
export type { MockEndpoint, AxiosLikeResponse, AxiosLikeRequestConfig, AxiosLikeError };
