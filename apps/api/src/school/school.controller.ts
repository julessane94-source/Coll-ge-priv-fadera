import {
  Body, Controller, Get, Param, Patch, Post, Query, UseGuards
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { CreateStudentDto } from "./dto/create-student.dto";
import { UpdateStudentDto } from "./dto/update-student.dto";
import { CreateClassDto } from "./dto/create-class.dto";
import { CreateAcademicYearDto } from "./dto/create-academic-year.dto";
import { CreateEnrollmentDto } from "./dto/create-enrollment.dto";
import { SchoolService } from "./school.service";

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class SchoolController {
  constructor(private readonly school: SchoolService) {}

  @Get("students")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "SURVEILLANT_GENERAL", "RESPONSABLE_PEDAGOGIQUE")
  listStudents(@Query("q") q?: string, @Query("classId") classId?: string) {
    return this.school.listStudents(q, classId);
  }

  @Get("students/:id")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "SURVEILLANT_GENERAL", "RESPONSABLE_PEDAGOGIQUE")
  getStudent(@Param("id") id: string) {
    return this.school.getStudent(id);
  }

  @Post("students")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  createStudent(@Body() dto: CreateStudentDto) {
    return this.school.createStudent(dto);
  }

  @Patch("students/:id")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  updateStudent(@Param("id") id: string, @Body() dto: UpdateStudentDto) {
    return this.school.updateStudent(id, dto);
  }

  @Get("classes")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "SURVEILLANT_GENERAL", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  listClasses(@Query("academicYearId") academicYearId?: string) {
    return this.school.listClasses(academicYearId);
  }

  @Post("classes")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "RESPONSABLE_PEDAGOGIQUE")
  createClass(@Body() dto: CreateClassDto) {
    return this.school.createClass(dto);
  }

  @Get("academic-years")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  listAcademicYears() {
    return this.school.listAcademicYears();
  }

  @Post("academic-years")
  @Roles("PRINCIPAL", "SUPER_ADMIN")
  createAcademicYear(@Body() dto: CreateAcademicYearDto) {
    return this.school.createAcademicYear(dto);
  }

  @Post("enrollments")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  createEnrollment(@Body() dto: CreateEnrollmentDto) {
    return this.school.createEnrollment(dto);
  }
}
