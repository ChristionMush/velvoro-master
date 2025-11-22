#!/usr/bin/env node

/**
 * Simple validation script to check if our API endpoints are properly structured
 */

const fs = require('fs');
const path = require('path');

const apiEndpoints = [
  'app/api/orders/route.ts',
  'app/api/orders/[id]/assign/route.ts',
  'app/api/orders/[id]/queue/route.ts',
  'app/api/riders/recommendations/route.ts',
  'app/api/orders/pickup-alerts/route.ts'
];

console.log('🔍 Validating API endpoints...\n');

let allValid = true;

for (const endpoint of apiEndpoints) {
  const filePath = path.join(process.cwd(), endpoint);
  
  if (!fs.existsSync(filePath)) {
    console.log(`❌ ${endpoint} - File does not exist`);
    allValid = false;
    continue;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  
  // Check for required imports
  const requiredImports = [
    'NextRequest',
    'NextResponse',
    'verifyToken',
    'getUserById'
  ];

  const missingImports = requiredImports.filter(imp => !content.includes(imp));
  
  // Check for HTTP method exports
  const hasExports = content.includes('export async function');
  
  // Check for error handling
  const hasErrorHandling = content.includes('try') && content.includes('catch');
  
  // Check for authentication
  const hasAuth = content.includes('authorization') && content.includes('Bearer');
  
  // Check for action logging
  const hasLogging = content.includes('actionLoggingService') || content.includes('logAction');

  console.log(`📁 ${endpoint}`);
  
  if (missingImports.length > 0) {
    console.log(`   ⚠️  Missing imports: ${missingImports.join(', ')}`);
  }
  
  if (!hasExports) {
    console.log(`   ❌ No HTTP method exports found`);
    allValid = false;
  } else {
    console.log(`   ✅ Has HTTP method exports`);
  }
  
  if (!hasErrorHandling) {
    console.log(`   ❌ No error handling found`);
    allValid = false;
  } else {
    console.log(`   ✅ Has error handling`);
  }
  
  if (!hasAuth) {
    console.log(`   ❌ No authentication found`);
    allValid = false;
  } else {
    console.log(`   ✅ Has authentication`);
  }
  
  if (!hasLogging) {
    console.log(`   ⚠️  No action logging found`);
  } else {
    console.log(`   ✅ Has action logging`);
  }
  
  console.log('');
}

// Check test files
const testFiles = [
  'lib/__tests__/api-endpoints-basic.test.ts',
  'lib/__tests__/api-endpoints-integration.test.ts'
];

console.log('🧪 Validating test files...\n');

for (const testFile of testFiles) {
  const filePath = path.join(process.cwd(), testFile);
  
  if (!fs.existsSync(filePath)) {
    console.log(`❌ ${testFile} - File does not exist`);
    allValid = false;
    continue;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  
  const hasDescribe = content.includes('describe(');
  const hasIt = content.includes('it(');
  const hasExpect = content.includes('expect(');

  console.log(`📁 ${testFile}`);
  
  if (!hasDescribe || !hasIt || !hasExpect) {
    console.log(`   ❌ Invalid test structure`);
    allValid = false;
  } else {
    console.log(`   ✅ Valid test structure`);
  }
  
  console.log('');
}

if (allValid) {
  console.log('🎉 All API endpoints are properly structured!');
  process.exit(0);
} else {
  console.log('❌ Some issues found with API endpoints');
  process.exit(1);
}