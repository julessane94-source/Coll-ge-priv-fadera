import { IsDateString, IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateTeacherDto {
  @IsString() @MinLength(1) @MaxLength(80)
  firstName!: string;

  @IsString() @MinLength(1) @MaxLength(80)
  lastName!: string;

  @IsOptional() @IsEmail() @MaxLength(160)
  email?: string;

  @IsString() @MinLength(6) @MaxLength(30)
  phone!: string;

  @IsOptional() @IsString() @MaxLength(40)
  employeeNumber?: string;

  @IsOptional() @IsString() @MaxLength(120)
  specialty?: string;

  @IsOptional() @IsDateString()
  hiredAt?: string;
}
