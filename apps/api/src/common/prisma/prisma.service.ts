import { Cron } from "@nestjs/schedule";
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { level: "query", emit: "event" },
        { level: "error", emit: "stdout" },
        { level: "warn", emit: "stdout" },
      ],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log("Database connected successfully");

      if (process.env.NODE_ENV === "development") {
        this.$on("query" as never, (e: any) => {
          this.logger.debug(`Query: ${e.query}`);
          this.logger.debug(`Duration: ${e.duration}ms`);
        });
      }
    } catch (error) {
      this.logger.warn(
        "Database connection failed. Application will continue but database operations will fail.",
      );
      this.logger.warn(
        "To fix this, ensure PostgreSQL is running and DATABASE_URL is correct.",
      );
      this.logger.warn(
        `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Neon scale-to-zero suspends the compute after ~5min idle, which leaves
   * pooled connections dead and the first request hanging on wake-up.
   * A lightweight ping every 4 minutes keeps the endpoint warm in dev
   * and low-traffic production.
   */
  @Cron("*/4 * * * *")
  async keepAlive() {
    try {
      await this.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.warn(
        `DB keep-alive failed: ${error instanceof Error ? error.message : "unknown"}`,
      );
    }
  }

  async onModuleDestroy() {
    try {
      await this.$disconnect();
      this.logger.log("Database disconnected");
    } catch {
      this.logger.warn("Error disconnecting from database");
    }
  }

  async cleanDatabase() {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Cannot clean database in production");
    }

    const models = Reflect.ownKeys(this).filter(
      (key) => key[0] !== "_" && key !== "constructor",
    );

    return Promise.all(
      models.map((modelKey) => {
        const model = this[modelKey as string];
        if (model && typeof model.deleteMany === "function") {
          return model.deleteMany();
        }
      }),
    );
  }
}
