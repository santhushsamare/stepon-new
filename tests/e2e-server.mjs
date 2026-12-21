process.env.DATABASE_PATH = process.env.E2E_DATABASE_PATH;
process.env.PORT = process.env.E2E_PORT;
process.env.HOST = "127.0.0.1";
process.env.NODE_ENV = "production";
if (!process.env.E2E_ADMIN_PASSWORD || !process.env.E2E_DATABASE_PATH)
  throw Error("Run with Playwright configuration.");
const { createUser } = await import("../server/auth.mjs");
createUser(
  "owner@example.test",
  "Test Store Owner",
  process.env.E2E_ADMIN_PASSWORD,
  "admin",
);
await import("../server/index.mjs");
