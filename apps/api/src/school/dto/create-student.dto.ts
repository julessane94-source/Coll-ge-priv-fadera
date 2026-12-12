import { IsDateString, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateStudentDto {
  @IsString() @MinLength(2) @MaxLength(40)
  matricule!: string;

  @IsString() @MinLength(1) @MaxLength(80)
  firstName!: string;

  @IsString() @MinLength(1) @MaxLength(80)
  lastName!: string;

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
