import { IsIn, IsString } from "class-validator";
import { BillingProviderName } from "../providers/payment-provider.interface";

export class CreateCheckoutDto {
  @IsString()
  planKey: string;

  @IsIn(["stripe", "paystack", "flutterwave"])
  provider: BillingProviderName;
}
