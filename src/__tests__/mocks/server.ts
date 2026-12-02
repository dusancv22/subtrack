import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import type { Subscription, CreateSubscriptionDto, User, Group } from '@/types'

// Mock user data
export const mockUser: User = {
  id: 'user-123',
  email: 'test@example.com',
  full_name: 'Test User',
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
}

// Mock group data
export const mockGroup: Group = {
  id: 'group-123',
  name: 'Test Group',
  description: 'A test group',
  created_by: 'user-123',
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
}

// Mock subscription data
export const mockSubscription: Subscription = {
  id: 'sub-123',
  user_id: 'user-123',
  group_id: null,
  name: 'Netflix',
  description: 'Video streaming service',
  cost: 15.99,
  currency: 'USD',
  billing_cycle: 'monthly',
  next_billing_date: '2024-01-15',
  is_active: true,
  category: 'Entertainment',
  url: null,
  payment_method_id: null,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
}

// Mock handlers
export const handlers = [
  // Create subscription endpoint
  http.post('/api/subscriptions', async ({ request }) => {
    const body = (await request.json()) as CreateSubscriptionDto
    
    // Simulate validation error
    if (body.name === 'ERROR_SUBSCRIPTION') {
      return HttpResponse.json(
        { 
          error: 'Invalid subscription name',
          message: 'Subscription name cannot be ERROR_SUBSCRIPTION'
        },
        { status: 400 }
      )
    }

    // Simulate server error
    if (body.name === 'SERVER_ERROR') {
      return HttpResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }

    // Simulate network error
    if (body.name === 'NETWORK_ERROR') {
      return HttpResponse.error()
    }

    // Create a successful subscription response
    const newSubscription: Subscription = {
      ...mockSubscription,
      id: `sub-${Date.now()}`,
      name: body.name,
      description: body.description || null,
      cost: body.cost,
      currency: body.currency || 'USD',
      billing_cycle: body.billing_cycle,
      next_billing_date: body.next_billing_date,
      category: body.category || null,
      group_id: body.group_id || null,
    }

    return HttpResponse.json(newSubscription, { status: 201 })
  }),

  // Get subscriptions endpoint
  http.get('/api/subscriptions', () => {
    return HttpResponse.json([mockSubscription])
  }),

  // Get groups endpoint
  http.get('/api/groups', () => {
    return HttpResponse.json([mockGroup])
  }),

  // Get user endpoint
  http.get('/api/user', () => {
    return HttpResponse.json(mockUser)
  }),

  // Supabase auth endpoints
  http.post('*/auth/v1/token', () => {
    return HttpResponse.json({
      access_token: 'mock-access-token',
      token_type: 'bearer',
      expires_in: 3600,
      user: mockUser,
    })
  }),

  http.get('*/auth/v1/user', () => {
    return HttpResponse.json(mockUser)
  }),
]

// Create the server instance
export const server = setupServer(...handlers)

// Helper function to add handlers for specific test cases
export const addHandlers = (...newHandlers: any[]) => {
  server.use(...newHandlers)
}

// Helper function to reset handlers to default
export const resetHandlers = () => {
  server.resetHandlers(...handlers)
}