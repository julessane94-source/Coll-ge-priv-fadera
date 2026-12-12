import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateGuardianDto {
  @IsString() @MinLength(1) @MaxLength(80)
  firstName!: string;

  @IsString() @MinLength(1) @MaxLength(80)
  lastName!: string;

  @IsString() @MinLength(6) @MaxLength(30)
  phone!: string;

  @IsOptional() @IsEmail() @MaxLength(160)
  email?: string;

  @IsOptional() @IsString() @MaxLength(240)
  address?: string;

  @IsString() studentId!: string;

  @IsString() @MinLength(2) @MaxLength(40)
  relation!: string;

  @IsOptional() @IsBoolean()
  isPrimary?: boolean;
}
