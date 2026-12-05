import { defineConfig } from 'vitest/config';

// Les tests d'intégration (avec base de données) n'utilisent QUE TEST_DATABASE_URL :
// ils vident les tables, on ne les pointe donc jamais sur la base de développement.
const testDb = process.env.TEST_DATABASE_URL;

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 20000,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'secret-de-test-0123456789abcdef0123456789',
      DATABASE_URL: testDb ?? 'postgresql://postgres:postgres@localhost:5432/campuslink_test',
      CLIENT_URL: 'http://localhost:5173',
      REQUIRE_EMAIL_VERIFICATION: 'true',
      RATE_LIMIT_DISABLED: 'true',
      OPENROUTER_API_KEY: '',
      GROQ_API_KEY: '',
      OLLAMA_BASE_URL: '',
      SMTP_HOST: '',
    },
  },
});
