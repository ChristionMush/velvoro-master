// Optional: configure or set up a testing framework before each test.
// If you delete this file, remove `setupFilesAfterEnv` from `jest.config.js`

import '@testing-library/jest-dom'

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}))

// Mock environment variables for testing
process.env.JWT_SECRET = 'test-secret-key'
process.env.DATABASE_URL = 'postgresql://localhost:5432/velvoro_test'
process.env.NODE_ENV = 'test'