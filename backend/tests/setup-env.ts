// Fake-but-valid settings so config/env.ts accepts them during tests.
// The real database URL is set per test file by the in-memory MongoDB server.
process.env.NODE_ENV = "test";
process.env.MONGO_URL ??= "mongodb://127.0.0.1:1/placeholder";
process.env.BETTER_AUTH_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.FRONTEND_URL = "http://localhost:3000";
process.env.PAYSTACK_SECRET_KEY = "sk_test_fake_key_for_tests";
process.env.REQUIRE_EMAIL_VERIFICATION = "false";
