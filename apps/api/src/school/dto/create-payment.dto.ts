import { IsNumber, IsString, Min, MinLength } from "class-validator";
export class CreatePaymentDto {
 @IsString() studentId!: string;
 @IsString() feeId!: string;
 @IsNumber() @Min(1) amount!: number;
 @IsString() @MinLength(2) method!: string;
}
