import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateClassDto {
  @IsString() @MinLength(1) @MaxLength(40)
  name!: string;

  @IsString() @MinLength(1) @MaxLength(40)
  level!: string;

  @IsOptional() @IsString() @MaxLength(30)
  series?: string;

  @IsString()
  academicYearId!: string;
}
