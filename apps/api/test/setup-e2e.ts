// E2E tests must run against a dedicated test database, never production.
// Preferred: set E2E_DATABASE_URL (a Neon test branch or local test DB).
// It is mapped onto DATABASE_URL before the app module loads.
const e2eUrl = process.env.E2E_DATABASE_URL;
if (e2eUrl) {
  process.env.DATABASE_URL = e2eUrl;
}

const url = process.env.DATABASE_URL || "";
if (!url) {
  throw new Error(
    "DATABASE_URL is required for e2e tests. Set E2E_DATABASE_URL to a test database.",
  );
}
if (url.includes("ep-polished-base")) {
  throw new Error(
    "Refusing to run e2e tests against the production database endpoint.",
  );
}
