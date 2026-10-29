import { Module } from "@nestjs/common";
import { ConfigModule as NestConfigModule } from "@nestjs/config";
import { envSchema } from "./env.validation";

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env", "../../.env.local", "../../.env"],
      validate: (config) => {
        try {
          return envSchema.parse(config);
        } catch (error) {
          console.error("Environment validation failed:");
          console.error(error);
          throw new Error("Invalid environment configuration");
        }
      },
    }),
  ],
})
export class ConfigModule {}
