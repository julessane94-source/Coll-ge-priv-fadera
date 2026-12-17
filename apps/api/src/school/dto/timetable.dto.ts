import { IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from "class-validator";

export class TimetableQueryDto {
  @IsOptional() @IsUUID() classId?: string;
  @IsOptional() @IsUUID() academicYearId?: string;
}

export class ClassRosterQueryDto {
  @IsUUID() classId!: string;
  @IsUUID() academicYearId!: string;
}

export class CreateTimetableEntryDto {
  @IsUUID() classId!: string;
  @IsUUID() academicYearId!: string;
  @IsInt() @Min(1) @Max(6) dayOfWeek!: number;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) startTime!: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) endTime!: string;
  @IsString() @MaxLength(100) subject!: string;
  @IsOptional() @IsUUID() teacherAssignmentId?: string;
  @IsOptional() @IsString() @MaxLength(80) room?: string;
}
