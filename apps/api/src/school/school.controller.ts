import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { CreateStudentDto } from "./dto/create-student.dto";
import { UpdateStudentDto } from "./dto/update-student.dto";
import { CreateClassDto } from "./dto/create-class.dto";
import { CreateAcademicYearDto } from "./dto/create-academic-year.dto";
import { CreateEnrollmentDto } from "./dto/create-enrollment.dto";
import { CreateGuardianDto } from "./dto/create-guardian.dto";
import { CreateTeacherDto } from "./dto/create-teacher.dto";
import { CreateStaffDto } from "./dto/create-staff.dto";
import { UpdateStaffDto } from "./dto/update-staff.dto";
import { CreateSchoolFeeDto } from "./dto/create-school-fee.dto";
import { CreatePaymentDto } from "./dto/create-payment.dto";
import { AttendanceRosterQueryDto, BulkAttendanceDto, RecordAttendanceDto } from "./dto/bulk-attendance.dto";
import { ClassRosterQueryDto, CreateTimetableEntryDto, TimetableQueryDto } from "./dto/timetable.dto";
import { SchoolService } from "./school.service";
import { CurrentUser, AuthenticatedUser } from "../auth/current-user.decorator";

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class SchoolController {
  constructor(private readonly school: SchoolService) {}

  @Get("parent/portal")
  @Roles("PARENT")
  parentPortal(@CurrentUser() user: AuthenticatedUser) {
    return this.school.getParentPortal(user.id);
  }

  @Get("students/available-accounts")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  listUnlinkedStudentAccounts() {
    return this.school.listUnlinkedStudentAccounts();
  }

  @Get("student/portal")
  @Roles("ELEVE")
  studentPortal(@CurrentUser() user: AuthenticatedUser) {
    return this.school.getStudentPortal(user.id);
  }

  @Patch("students/:id/account")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  linkStudentAccount(@Param("id") id: string, @Body("userId") userId: string) {
    return this.school.linkStudentAccount(id, userId);
  }

  @Post("students/:id/account")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  createStudentAccount(@Param("id") id: string) {
    return this.school.createStudentAccount(id);
  }

  @Get("students")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "SURVEILLANT_GENERAL", "RESPONSABLE_PEDAGOGIQUE")
  listStudents(@Query("q") q?: string, @Query("classId") classId?: string) {
    return this.school.listStudents(q, classId);
  }

  @Get("classes/:id/roster")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "SURVEILLANT_GENERAL", "RESPONSABLE_PEDAGOGIQUE")
  getClassRoster(@Param("id") id: string) { return this.school.getClassRoster(id); }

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
  listClasses(@Query("academicYearId") academicYearId: string | undefined, @CurrentUser() user: AuthenticatedUser) {
    return this.school.listClasses(academicYearId, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Get("teacher/assignments")
  @Roles("ENSEIGNANT")
  listMyTeacherAssignments(@CurrentUser() user: AuthenticatedUser) {
    return this.school.listTeacherAssignments(user.id);
  }

  @Get("teacher/class-roster")
  @Roles("ENSEIGNANT")
  teacherClassRoster(@Query() query: ClassRosterQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.school.getTeacherClassRoster(query.classId, query.academicYearId, user.id);
  }

  @Get("teacher/assignments/manage")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "RESPONSABLE_PEDAGOGIQUE", "SURVEILLANT_GENERAL")
  listAllTeacherAssignments() {
    return this.school.listAllTeacherAssignments();
  }

  @Patch("teacher/assignments/:id")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "RESPONSABLE_PEDAGOGIQUE")
  updateTeacherAssignment(@Param("id") id: string, @Body() body: { subject?: string; status?: "ACTIVE" | "INACTIVE" }) {
    return this.school.updateTeacherAssignment(id, body);
  }

  @Post("teacher/assignments")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "RESPONSABLE_PEDAGOGIQUE")
  assignTeacher(@Body() body: { teacherProfileId: string; classId: string; academicYearId: string; subject: string }) {
    return this.school.assignTeacher(body);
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

  @Get("guardians")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "SURVEILLANT_GENERAL")
  listGuardians(@Query("q") q?: string) {
    return this.school.listGuardians(q);
  }

  @Post("guardians")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  createGuardian(@Body() dto: CreateGuardianDto) {
    return this.school.createGuardian(dto);
  }

  @Post("enrollments/bulk-transition")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  bulkTransitionStudents(@Body() body: { sourceClassId: string; targetYearId: string; promotedClassId: string; repeatedClassId?: string; promotedStudentIds: string[]; repeatedStudentIds: string[] }) {
    return this.school.bulkTransitionStudents(body);
  }

  @Post("enrollments")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "SURVEILLANT_GENERAL")
  createEnrollment(@Body() dto: CreateEnrollmentDto) {
    return this.school.createEnrollment(dto);
  }

  @Get("timetable")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  listTimetable(@Query() query: TimetableQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.school.listTimetable(query.classId, query.academicYearId, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Post("timetable")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL")
  createTimetableEntry(@Body() dto: CreateTimetableEntryDto) {
    return this.school.createTimetableEntry(dto);
  }

  @Delete("timetable/:id")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL")
  deleteTimetableEntry(@Param("id") id: string) {
    return this.school.deleteTimetableEntry(id);
  }

  @Get("finance")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "FINANCIER", "SECRETARIAT")
  listFinance(@Query("classId") classId?: string) {
    return this.school.listFinance(classId);
  }

  @Get("finance/cash-register")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "FINANCIER")
  listCashRegister(@Query("from") from?: string, @Query("to") to?: string) { return this.school.listCashRegister(from, to); }

  @Post("finance/cash-register")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "FINANCIER")
  createCashMovement(@Body() body: { direction: "IN" | "OUT"; category: string; description: string; amount: number; method: string; reference?: string; occurredAt?: string }, @CurrentUser() user: AuthenticatedUser) { return this.school.createCashMovement(body, user.id); }

  @Post("finance/fees")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "FINANCIER")
  createSchoolFee(@Body() dto: CreateSchoolFeeDto) {
    return this.school.createSchoolFee(dto);
  }

  @Post("finance/payments")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "FINANCIER", "SECRETARIAT")
  recordPayment(@Body() dto: CreatePaymentDto) {
    return this.school.recordPayment(dto);
  }


  @Get("grades")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT", "SECRETARIAT", "SURVEILLANT_GENERAL")
  listGrades(@Query("studentId") studentId: string | undefined, @Query("classId") classId: string | undefined, @Query("academicYearId") academicYearId: string | undefined, @CurrentUser() user: AuthenticatedUser) {
    return this.school.listGrades(studentId, classId, academicYearId, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Post("grades")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  recordGrade(@Body() dto: { studentId: string; classId: string; academicYearId: string; subject: string; assessment: string; score: number; maxScore?: number; coefficient?: number; term: string; comment?: string }, @CurrentUser() user: AuthenticatedUser) {
    return this.school.recordGrade(dto, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Get("attendance")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  listAttendance(@Query("classId") classId: string | undefined, @Query("date") date: string | undefined, @Query("studentId") studentId: string | undefined, @CurrentUser() user: AuthenticatedUser) {
    return this.school.listAttendance(classId, date, studentId, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Get("attendance/roster")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  attendanceRoster(@Query() query: AttendanceRosterQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.school.getAttendanceRoster(query.classId, query.academicYearId, query.date, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Post("attendance/bulk")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  recordAttendanceBulk(@Body() dto: BulkAttendanceDto, @CurrentUser() user: AuthenticatedUser) {
    return this.school.recordAttendanceBulk(dto, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Post("attendance")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT")
  recordAttendance(@Body() dto: RecordAttendanceDto, @CurrentUser() user: AuthenticatedUser) {
    return this.school.recordAttendance(dto, user.role === "ENSEIGNANT" ? user.id : undefined);
  }

  @Get("staff")
  @Roles("PRINCIPAL", "SUPER_ADMIN")
  listStaff(@Query("q") q?: string) {
    return this.school.listStaff(q);
  }

  @Get("staff/accounts")
  @Roles("PRINCIPAL", "SUPER_ADMIN")
  listStaffAccounts() {
    return this.school.listStaffAccounts();
  }

  @Patch("staff/accounts/:userId/email")
  @Roles("PRINCIPAL", "SUPER_ADMIN")
  updateStaffAccountEmail(@Param("userId") userId: string, @Body("email") email: string) {
    return this.school.updateStaffAccountEmail(userId, email);
  }

  @Post("staff/accounts/:userId/reset-password")
  @Roles("PRINCIPAL", "SUPER_ADMIN")
  resetStaffAccountPassword(@Param("userId") userId: string) {
    return this.school.resetStaffAccountPassword(userId);
  }

  @Post("staff")
  @Roles("PRINCIPAL", "SUPER_ADMIN")
  createStaff(@Body() dto: CreateStaffDto) {
    return this.school.createStaff(dto);
  }

  @Patch("staff/:id")
  @Roles("PRINCIPAL", "SUPER_ADMIN")
  updateStaff(@Param("id") id: string, @Body() dto: UpdateStaffDto) {
    return this.school.updateStaff(id, dto);
  }

  @Get("teachers")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "SURVEILLANT_GENERAL")
  listTeachers(@Query("q") q?: string) {
    return this.school.listTeachers(q);
  }

  @Post("teachers")
  @Roles("PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT")
  createTeacher(@Body() dto: CreateTeacherDto) {
    return this.school.createTeacher(dto);
  }

}
