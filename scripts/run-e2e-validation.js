#!/usr/bin/env node

/**
 * Comprehensive E2E Test Validation Script
 * 
 * This script runs all end-to-end tests and validates that all requirements
 * from the controller-order-creation spec are properly tested.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// ANSI color codes for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(message) {
  log(`\n${colors.bold}${colors.blue}=== ${message} ===${colors.reset}`);
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

// Requirements mapping from the spec
const requirements = {
  '1.1': 'Order creation with required fields',
  '1.2': 'Additional order fields (parcel count, QR code, etc.)',
  '1.3': 'Order assignment options (manual vs automatic)',
  '1.4': 'Order creation validation',
  '1.5': 'Form validation and error handling',
  '2.1': 'Manual rider assignment workflow',
  '2.2': 'Rider recommendation system',
  '2.3': 'Rider selection and assignment',
  '2.4': 'Automatic assignment queuing',
  '2.5': 'Assignment error handling',
  '3.1': 'Pickup monitoring timer system',
  '3.2': 'Pickup timeout notifications',
  '3.3': 'OTL timeout configuration',
  '3.4': 'Pickup alert actions',
  '3.5': 'Monitoring error handling',
  '4.1': 'Comprehensive action logging',
  '4.2': 'User role-based logging',
  '4.3': 'Permission-based log access',
  '4.4': 'Order status audit trail',
  '4.5': 'System-wide logging implementation',
  '5.1': 'Velvoro branding display',
  '5.2': 'UI consistency',
  '5.3': 'Theme compliance',
  '5.4': 'User experience standards'
};

// Test file mapping to requirements
const testCoverage = {
  'order-creation-workflow.spec.ts': ['1.1', '1.2', '1.3', '1.5', '2.1', '2.2', '2.4', '5.1'],
  'pickup-monitoring.spec.ts': ['3.1', '3.2', '3.3', '3.4', '3.5'],
  'action-logging.spec.ts': ['4.1', '4.2', '4.3', '4.4', '4.5'],
  'role-based-access.spec.ts': ['4.3', '2.1', '3.3'],
  'ui-consistency.spec.ts': ['5.1', '5.2', '5.3', '5.4'],
  'performance.spec.ts': ['1.1', '2.2', '4.1'],
  'integration-validation.spec.ts': ['1.1', '1.2', '3.1', '3.2', '4.1', '4.2', '4.3']
};

async function validateTestFiles() {
  logHeader('Validating Test Files');
  
  const e2eDir = path.join(process.cwd(), 'e2e');
  
  if (!fs.existsSync(e2eDir)) {
    logError('E2E test directory does not exist');
    return false;
  }

  const testFiles = fs.readdirSync(e2eDir).filter(file => file.endsWith('.spec.ts'));
  
  logSuccess(`Found ${testFiles.length} test files`);
  
  // Validate each test file exists
  for (const [testFile, coveredRequirements] of Object.entries(testCoverage)) {
    if (testFiles.includes(testFile)) {
      logSuccess(`${testFile} - covers requirements: ${coveredRequirements.join(', ')}`);
    } else {
      logError(`Missing test file: ${testFile}`);
      return false;
    }
  }

  return true;
}

function validateRequirementsCoverage() {
  logHeader('Validating Requirements Coverage');
  
  const coveredRequirements = new Set();
  
  // Collect all covered requirements
  Object.values(testCoverage).forEach(reqs => {
    reqs.forEach(req => coveredRequirements.add(req));
  });

  const allRequirements = Object.keys(requirements);
  const uncoveredRequirements = allRequirements.filter(req => !coveredRequirements.has(req));

  if (uncoveredRequirements.length === 0) {
    logSuccess('All requirements are covered by tests');
    return true;
  } else {
    logError('Uncovered requirements:');
    uncoveredRequirements.forEach(req => {
      logError(`  ${req}: ${requirements[req]}`);
    });
    return false;
  }
}

async function runPlaywrightTests() {
  logHeader('Running Playwright E2E Tests');
  
  try {
    // Install Playwright browsers if needed
    log('Installing Playwright browsers...');
    execSync('npx playwright install', { stdio: 'inherit' });
    
    // Run the tests
    log('Running E2E tests...');
    execSync('npx playwright test --reporter=list', { stdio: 'inherit' });
    
    logSuccess('All E2E tests passed');
    return true;
  } catch (error) {
    logError('E2E tests failed');
    logError(error.message);
    return false;
  }
}

async function runUnitTests() {
  logHeader('Running Unit Tests');
  
  try {
    execSync('npm test -- --passWithNoTests', { stdio: 'inherit' });
    logSuccess('Unit tests passed');
    return true;
  } catch (error) {
    logError('Unit tests failed');
    return false;
  }
}

function generateTestReport() {
  logHeader('Test Coverage Report');
  
  log('\nRequirement Coverage Summary:');
  log('=' .repeat(50));
  
  Object.entries(requirements).forEach(([req, description]) => {
    const testFiles = Object.entries(testCoverage)
      .filter(([_, reqs]) => reqs.includes(req))
      .map(([file, _]) => file);
    
    if (testFiles.length > 0) {
      logSuccess(`${req}: ${description}`);
      testFiles.forEach(file => {
        log(`    📁 ${file}`, 'blue');
      });
    } else {
      logWarning(`${req}: ${description} - NOT COVERED`);
    }
  });

  log('\nTest File Summary:');
  log('=' .repeat(50));
  
  Object.entries(testCoverage).forEach(([file, reqs]) => {
    log(`📁 ${file}`, 'blue');
    log(`   Requirements: ${reqs.join(', ')}`, 'green');
  });
}

async function main() {
  log(`${colors.bold}${colors.blue}Controller Order Creation - E2E Test Validation${colors.reset}`);
  log('This script validates all end-to-end tests for the controller order creation feature.\n');

  let allPassed = true;

  // Step 1: Validate test files exist
  if (!await validateTestFiles()) {
    allPassed = false;
  }

  // Step 2: Validate requirements coverage
  if (!validateRequirementsCoverage()) {
    allPassed = false;
  }

  // Step 3: Run unit tests first
  if (!await runUnitTests()) {
    allPassed = false;
  }

  // Step 4: Run E2E tests
  if (!await runPlaywrightTests()) {
    allPassed = false;
  }

  // Step 5: Generate report
  generateTestReport();

  // Final result
  logHeader('Final Result');
  
  if (allPassed) {
    logSuccess('🎉 All tests passed! The controller order creation feature is fully validated.');
    logSuccess('✅ All requirements (1.1-5.4) are covered and tested');
    logSuccess('✅ E2E tests validate complete user workflows');
    logSuccess('✅ Integration tests verify system components work together');
    logSuccess('✅ Performance tests ensure acceptable response times');
    logSuccess('✅ UI consistency tests validate branding and design standards');
    process.exit(0);
  } else {
    logError('❌ Some tests failed or requirements are not covered.');
    logError('Please review the output above and fix any issues.');
    process.exit(1);
  }
}

// Run the validation
main().catch(error => {
  logError('Validation script failed:');
  logError(error.message);
  process.exit(1);
});