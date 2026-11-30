import { envSchema } from "./env.validation";

describe("Environment Validation", () => {
  it("should validate valid environment variables", () => {
    const validEnv = {
      NODE_ENV: "development",
      PORT: "3001",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      FRONTEND_URL: "http://localhost:3000",
      JWT_SECRET: "a".repeat(32),
      JWT_EXPIRES_IN: "7d",
      META_APP_SECRET: "secret",
      META_VERIFY_TOKEN: "token",
      WHATSAPP_ACCESS_TOKEN: "token",
      WHATSAPP_PHONE_NUMBER_ID: "id",
      WHATSAPP_BUSINESS_ACCOUNT_ID: "id",
      WHATSAPP_API_VERSION: "v20.0",
      GEMINI_API_KEY: "key",
      GEMINI_MODEL: "gemini-1.5-flash",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      THROTTLE_TTL: "60",
      THROTTLE_LIMIT: "10",
      CORS_ORIGIN: "http://localhost:3000",
      LOG_LEVEL: "info",
      LOG_QUERIES: "false",
      LOG_DIR: "./logs",
    };

    const result = envSchema.parse(validEnv);
    expect(result).toEqual(validEnv);
  });

  it("should fail with invalid NODE_ENV", () => {
    const invalidEnv = {
      NODE_ENV: "invalid",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      JWT_SECRET: "a".repeat(32),
      META_APP_SECRET: "secret",
      META_VERIFY_TOKEN: "token",
      WHATSAPP_ACCESS_TOKEN: "token",
      WHATSAPP_PHONE_NUMBER_ID: "id",
      WHATSAPP_BUSINESS_ACCOUNT_ID: "id",
      GEMINI_API_KEY: "key",
    };

    expect(() => envSchema.parse(invalidEnv)).toThrow();
  });

  it("should fail with short JWT_SECRET", () => {
    const invalidEnv = {
      NODE_ENV: "development",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      JWT_SECRET: "short",
      META_APP_SECRET: "secret",
      META_VERIFY_TOKEN: "token",
      WHATSAPP_ACCESS_TOKEN: "token",
      WHATSAPP_PHONE_NUMBER_ID: "id",
      WHATSAPP_BUSINESS_ACCOUNT_ID: "id",
      GEMINI_API_KEY: "key",
    };

    expect(() => envSchema.parse(invalidEnv)).toThrow();
  });

  it("should apply defaults for optional fields", () => {
    const minimalEnv = {
      NODE_ENV: "development",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      JWT_SECRET: "a".repeat(32),
      META_APP_SECRET: "secret",
      META_VERIFY_TOKEN: "token",
      WHATSAPP_ACCESS_TOKEN: "token",
      WHATSAPP_PHONE_NUMBER_ID: "id",
      WHATSAPP_BUSINESS_ACCOUNT_ID: "id",
      GEMINI_API_KEY: "key",
    };

    const result = envSchema.parse(minimalEnv);
    expect(result.PORT).toBe("3001");
    expect(result.FRONTEND_URL).toBe("http://localhost:3000");
    expect(result.JWT_EXPIRES_IN).toBe("7d");
    expect(result.GEMINI_MODEL).toBe("gemini-1.5-flash");
    expect(result.LOG_LEVEL).toBe("info");
    expect(result.LOG_QUERIES).toBe("false");
    expect(result.LOG_DIR).toBe("./logs");
  });
});
