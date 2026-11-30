import { Global, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "../auth/auth.module";
import { BillingController } from "./billing.controller";
import { BillingService } from "./billing.service";
import { StripeProvider } from "./providers/stripe.provider";
import { PaystackProvider } from "./providers/paystack.provider";
import { FlutterwaveProvider } from "./providers/flutterwave.provider";

@Global()
@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [BillingController],
  providers: [BillingService, StripeProvider, PaystackProvider, FlutterwaveProvider],
  exports: [BillingService],
})
export class BillingModule {}
