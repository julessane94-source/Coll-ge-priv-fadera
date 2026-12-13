import { IsOptional, IsString, MinLength } from "class-validator";

export class LoginDto {
  @IsOptional() @IsString() @MinLength(5)
  email?: string;

  @IsOptional() @IsString() @MinLength(5)
  identifier?: string;

  @IsString() @MinLength(8)
  password!: string;
}
