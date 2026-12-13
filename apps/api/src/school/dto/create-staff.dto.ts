import { IsDateString, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export const STAFF_ROLES = ["SURVEILLANT_GENERAL", "FINANCIER", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "BIBLIOTHECAIRE", "ENSEIGNANT"] as const;

export class CreateStaffDto {
  @IsString() @MinLength(1) @MaxLength(80) firstName!: string;
  @IsString() @MinLength(1) @MaxLength(80) lastName!: string;
  @IsEmail() @MaxLength(160) email!: string;
  @IsString() @MinLength(6) @MaxLength(30) phone!: string;
  @IsString() @MinLength(2) @MaxLength(80) jobTitle!: string;
  @IsIn(STAFF_ROLES) role!: typeof STAFF_ROLES[number];
  @IsOptional() @IsString() @MaxLength(40) employeeNumber?: string;
  @IsOptional() @IsDateString() hiredAt?: string;
}
