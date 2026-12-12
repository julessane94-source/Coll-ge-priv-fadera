import { IsDateString, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class UpdateStudentDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80)
  firstName?: string;

  @IsOptional() @IsString() @MinLength(1) @MaxLength(80)
  lastName?: string;

  @IsOptional() @IsDateString()
  birthDate?: string;

  @IsOptional() @IsString() @MaxLength(120)
  birthPlace?: string;

  @IsOptional() @IsIn(["M", "F"])
  gender?: string;

  @IsOptional() @IsString() @MaxLength(240)
  address?: string;

  @IsOptional() @IsString() @MaxLength(30)
  phone?: string;
}
