export default {
  testEnvironment: 'node',
  transform: {},
  extensionsToTreatAsEsm: ['.mjs'],
  testMatch: ['**/__tests__/**/*.test.mjs'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/index.js',
  ],
  coveragePathIgnorePatterns: ['/node_modules/'],
};
