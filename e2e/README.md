# End-to-End Tests for Controller Order Creation Feature

This directory contains comprehensive end-to-end tests that validate all requirements for the Controller Order Creation feature as specified in `.kiro/specs/controller-order-creation/`.

## Test Coverage

### Requirements Coverage Matrix

| Requirement | Description | Test Files |
|-------------|-------------|------------|
| 1.1 | Order creation with required fields | `order-creation-workflow.spec.ts`, `complete-system-validation.spec.ts` |
| 1.2 | Additional order fields (parcel count, QR code, etc.) | `order-creation-workflow.spec.ts`, `complete-system-validation.spec.ts` |
| 1.3 | Order assignment options (manual vs automatic) | `order-creation-workflow.spec.ts`, `complete-system-validation.spec.ts` |
| 1.4 | Order creation validation | `order-creation-workflow.spec.ts` |
| 1.5 | Form validation and error handling | `order-creation-workflow.spec.ts`, `complete-system-validation.spec.ts` |
| 2.1 | Manual rider assignment workflow | `order-creation-workflow.spec.ts`, `role-based-access.spec.ts` |
| 2.2 | Rider recommendation system | `order-creation-workflow.spec.ts`, `performance.spec.ts` |
| 2.3 | Rider selection and assignment | `order-creation-workflow.spec.ts` |
| 2.4 | Automatic assignment queuing | `order-creation-workflow.spec.ts`, `complete-system-validation.spec.ts` |
| 2.5 | Assignment error handling | `complete-system-validation.spec.ts` |
| 3.1 | Pickup monitoring timer system | `pickup-monitoring.spec.ts`, `integration-validation.spec.ts` |
| 3.2 | Pickup timeout notifications | `pickup-monitoring.spec.ts`, `integration-validation.spec.ts` |
| 3.3 | OTL timeout configuration | `pickup-monitoring.spec.ts`, `role-based-access.spec.ts` |
| 3.4 | Pickup alert actions | `pickup-monitoring.spec.ts`, `complete-system-validation.spec.ts` |
| 3.5 | Monitoring error handling | `pickup-monitoring.spec.ts`, `complete-system-validation.spec.ts` |
| 4.1 | Comprehensive action logging | `action-logging.spec.ts`, `performance.spec.ts`, `integration-validation.spec.ts` |
| 4.2 | User role-based logging | `action-logging.spec.ts`, `integration-validation.spec.ts` |
| 4.3 | Permission-based log access | `action-logging.spec.ts`, `role-based-access.spec.ts`, `integration-validation.spec.ts` |
| 4.4 | Order status audit trail | `action-logging.spec.ts`, `complete-system-validation.spec.ts` |
| 4.5 | System-wide logging implementation | `action-logging.spec.ts`, `complete-system-validation.spec.ts` |
| 5.1 | Velvoro branding display | `order-creation-workflow.spec.ts`, `ui-consistency.spec.ts` |
| 5.2 | UI consistency | `ui-consistency.spec.ts`, `complete-system-validation.spec.ts` |
| 5.3 | Theme compliance | `ui-consistency.spec.ts`, `complete-system-validation.spec.ts` |
| 5.4 | User experience standards | `ui-consistency.spec.ts`, `complete-system-validation.spec.ts` |

## Test Files Overview

### 1. `order-creation-workflow.spec.ts`
Tests the complete order creation workflow including:
- Form validation and submission
- Manual and automatic assignment flows
- Rider recommendation system
- Branding display requirements

### 2. `pickup-monitoring.spec.ts`
Tests pickup monitoring functionality:
- Overdue pickup alerts
- Alert action handling (reassign, contact, dismiss)
- OTL timeout configuration
- Real-time monitoring updates

### 3. `action-logging.spec.ts`
Tests comprehensive action logging:
- Multi-role action logging
- Permission-based log access
- Audit trail maintenance
- Log data structure validation

### 4. `role-based-access.spec.ts`
Tests role-based access control:
- Feature access by role
- API endpoint restrictions
- Store-level permissions
- Unauthorized access prevention

### 5. `ui-consistency.spec.ts`
Tests UI consistency and branding:
- Velvoro theme compliance
- Responsive design
- Accessibility standards
- Loading states and feedback

### 6. `performance.spec.ts`
Tests performance requirements:
- Database operation performance
- API response times
- Concurrent operation handling
- Memory usage optimization

### 7. `integration-validation.spec.ts`
Tests system integration:
- Order creation with pickup monitoring
- Action logging integration
- Authentication system integration
- Database schema integration
- Error handling across components

### 8. `complete-system-validation.spec.ts`
Comprehensive end-to-end validation:
- Complete workflow testing
- All requirements in single test
- Cross-component integration
- Error recovery validation

## Running the Tests

### Prerequisites
```bash
npm install
npx playwright install
```

### Run All E2E Tests
```bash
npm run test:e2e
```

### Run Tests with UI
```bash
npm run test:e2e:ui
```

### Run Tests in Headed Mode
```bash
npm run test:e2e:headed
```

### Run Complete Validation
```bash
npm run test:validate
```

### Run Specific Test File
```bash
npx playwright test order-creation-workflow.spec.ts
```

### Run Tests for Specific Browser
```bash
npx playwright test --project=chromium
```

## Test Configuration

### Browser Support
- Chromium (Chrome/Edge)
- Firefox
- WebKit (Safari)

### Test Environment
- Base URL: `http://localhost:3000`
- Automatic dev server startup
- Mock authentication and API responses

### Performance Thresholds
- Order creation: < 1000ms
- Rider recommendations: < 500ms
- Action logging: < 100ms
- Page load: < 2000ms
- API responses: < 300ms

## Mock Data and Helpers

The tests use comprehensive mock data and helper functions defined in `test-config.ts`:

### Test Users
- Rider, Controller, OTL, Regional Manager, Central Admin
- Each with appropriate permissions and store associations

### Mock Data
- Sample orders with various statuses
- Rider recommendations with performance metrics
- Action logs with different user roles
- Pickup alerts with various priorities

### Helper Functions
- User authentication setup
- Common API mocking
- Form filling utilities
- Performance measurement tools

## Debugging Tests

### Screenshots
Tests automatically capture screenshots on failure in `test-results/`

### Video Recording
Enable video recording by adding to `playwright.config.ts`:
```typescript
use: {
  video: 'retain-on-failure'
}
```

### Debug Mode
Run tests in debug mode:
```bash
npx playwright test --debug
```

### Trace Viewer
View test traces:
```bash
npx playwright show-trace test-results/trace.zip
```

## Continuous Integration

The tests are designed to run in CI environments:
- Headless by default
- Retry on failure (2 retries in CI)
- Parallel execution disabled in CI for stability
- HTML report generation

## Test Maintenance

### Adding New Tests
1. Create test file in `e2e/` directory
2. Follow existing naming convention: `feature-name.spec.ts`
3. Use test helpers from `test-config.ts`
4. Update requirements coverage in this README

### Updating Mock Data
- Modify `test-config.ts` for new mock scenarios
- Ensure backward compatibility with existing tests
- Update test documentation

### Performance Monitoring
- Monitor test execution times
- Update performance thresholds as needed
- Add new performance tests for new features

## Troubleshooting

### Common Issues

1. **Tests timing out**
   - Increase timeout in test configuration
   - Check if dev server is running properly
   - Verify mock API responses are configured

2. **Authentication failures**
   - Ensure test users are properly configured
   - Check localStorage setup in test helpers
   - Verify JWT token mocking

3. **Element not found**
   - Check data-testid attributes in components
   - Verify component rendering conditions
   - Use proper wait strategies

4. **Performance test failures**
   - Check system performance during test run
   - Adjust performance thresholds if needed
   - Verify mock response times

### Getting Help

1. Check test output and screenshots in `test-results/`
2. Run tests in headed mode to see browser interactions
3. Use debug mode to step through test execution
4. Review mock data and API responses in `test-config.ts`

## Coverage Report

Run the validation script to get a comprehensive coverage report:
```bash
npm run test:validate
```

This will show:
- Requirements coverage summary
- Test file mapping
- Performance validation
- Integration test results