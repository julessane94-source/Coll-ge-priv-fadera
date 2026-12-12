import { IsString } from "class-validator";

export class CreateEnrollmentDto {
  @IsString()
  studentId!: string;

  @IsString()
  academicYearId!: string;

  @IsString()
  classId!: string;
}
