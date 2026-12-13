import { IsDateString, IsNumber, IsString, Min, MinLength } from "class-validator";
export class CreateSchoolFeeDto {
 @IsString() @MinLength(2) label!: string;
 @IsNumber() @Min(1) amount!: number;
 @IsString() classId!: string;
 @IsString() academicYearId!: string;
 @IsDateString() dueDate!: string;
}
