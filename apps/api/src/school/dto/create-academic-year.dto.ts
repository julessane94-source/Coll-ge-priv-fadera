import { IsBoolean, IsDateString, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateAcademicYearDto {
  @IsString() @MinLength(4) @MaxLength(20)
  name!: string;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsOptional() @IsBoolean()
  isCurrent?: boolean;
}
