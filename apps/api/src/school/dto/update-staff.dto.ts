import { IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { STAFF_ROLES } from "./create-staff.dto";

export class UpdateStaffDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) firstName?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) lastName?: string;
  @IsOptional() @IsString() @MinLength(6) @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) jobTitle?: string;
  @IsOptional() @IsIn(STAFF_ROLES) role?: typeof STAFF_ROLES[number];
  @IsOptional() @IsIn(["ACTIVE", "INACTIVE"]) status?: "ACTIVE" | "INACTIVE";
  @IsOptional() @IsString() @MaxLength(40) employeeNumber?: string;
}
