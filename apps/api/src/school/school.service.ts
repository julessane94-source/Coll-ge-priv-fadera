import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { randomBytes, randomUUID } from "crypto";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { CreateStudentDto } from "./dto/create-student.dto";
import { UpdateStudentDto } from "./dto/update-student.dto";
import { CreateClassDto } from "./dto/create-class.dto";
import { CreateAcademicYearDto } from "./dto/create-academic-year.dto";
import { CreateEnrollmentDto } from "./dto/create-enrollment.dto";
import { CreateGuardianDto } from "./dto/create-guardian.dto";
import { CreateTeacherDto } from "./dto/create-teacher.dto";
import { CreateSchoolFeeDto } from "./dto/create-school-fee.dto";
import { CreatePaymentDto } from "./dto/create-payment.dto";
import { ATTENDANCE_STATUSES, AttendanceEntryDto, BulkAttendanceDto, RecordAttendanceDto } from "./dto/bulk-attendance.dto";
import { CreateTimetableEntryDto } from "./dto/timetable.dto";

@Injectable()
export class SchoolService {
  constructor(private readonly prisma: PrismaService) {}

  listStudents(q?: string, classId?: string) {
    const search = q?.trim();
    return this.prisma.student.findMany({
      where: {
        status: "ACTIVE",
        ...(search ? {
          OR: [
            { matricule: { contains: search, mode: "insensitive" } },
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } }
          ]
        } : {}),
        ...(classId ? {
          enrollments: { some: { classId, status: "ACTIVE" } }
        } : {})
      },
      select: {
        id: true, matricule: true, firstName: true, lastName: true, userId: true,
        birthDate: true, birthPlace: true, gender: true, address: true, phone: true,
        status: true, createdAt: true,
        enrollments: {
          where: { status: "ACTIVE" },
          select: {
            id: true, status: true,
            academicYear: { select: { id: true, name: true } },
            schoolClass: { select: { id: true, name: true, level: true, series: true } }
          },
          take: 1
        }
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 200
    });
  }

  async getStudent(id: string) {
    const student = await this.prisma.student.findUnique({
      where: { id },
      include: {
        enrollments: {
          include: {
            academicYear: { select: { id: true, name: true } },
            schoolClass: { select: { id: true, name: true, level: true, series: true } }
          },
          orderBy: { enrolledAt: "desc" }
        },
        guardians: {
          include: { guardian: true }
        }
      }
    });
    if (!student) throw new NotFoundException("Élève introuvable.");
    return student;
  }

  async createStudent(dto: CreateStudentDto & { classId: string }) {
    const schoolClass = await this.prisma.schoolClass.findUnique({ where: { id: dto.classId }, include: { academicYear: true } });
    if (!schoolClass) throw new NotFoundException("Classe introuvable.");
    if (schoolClass.academicYear.isClosed) throw new BadRequestException("Inscription impossible : année scolaire clôturée.");
    const matricule = "FDF-" + new Date().getFullYear() + "-" + randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
    return this.prisma.$transaction(async (tx) => {
      const student = await tx.student.create({ data: { matricule, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(), birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined, birthPlace: dto.birthPlace?.trim(), gender: dto.gender, address: dto.address?.trim(), phone: dto.phone?.trim() } });
      const studentTemporaryPassword = randomBytes(18).toString("base64url");
      const studentPasswordHash = await argon2.hash(studentTemporaryPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
      const studentUser = await tx.user.create({ data: { email: `student.${matricule.toLowerCase()}@eleves.fodefadera.local`, passwordHash: studentPasswordHash, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(), role: "ELEVE", status: "ACTIVE", mustChangePassword: true } });
      await tx.student.update({ where: { id: student.id }, data: { userId: studentUser.id } });
      await tx.enrollment.create({ data: { studentId: student.id, academicYearId: schoolClass.academicYearId, classId: schoolClass.id, status: "ACTIVE" } });
      const guardianPhone = dto.guardianPhone.replace(/[^0-9+]/g, "");
      const phoneDigits = guardianPhone.replace(/\D/g, "");
      if (phoneDigits.length < 8) throw new BadRequestException("Le numéro du parent est invalide.");
      let guardian = await tx.guardian.findFirst({ where: { phone: guardianPhone } });
      let parentAccountCreated = false;
      if (!guardian) {
        const initialParentPassword = process.env.PARENT_INITIAL_PASSWORD;
        if (!initialParentPassword || initialParentPassword.length < 12) throw new ConflictException("Le mot de passe initial des parents doit être configuré côté serveur (12 caractères minimum).");
        const passwordHash = await argon2.hash(initialParentPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
        const user = await tx.user.create({ data: { email: `parent.${phoneDigits}@parents.fodefadera.local`, passwordHash, firstName: dto.guardianFirstName.trim(), lastName: dto.guardianLastName.trim(), role: "PARENT", status: "ACTIVE", mustChangePassword: true } });
        guardian = await tx.guardian.create({ data: { firstName: dto.guardianFirstName.trim(), lastName: dto.guardianLastName.trim(), phone: guardianPhone, userId: user.id } });
        parentAccountCreated = true;
      } else {
        if (guardian.firstName.toLowerCase() !== dto.guardianFirstName.trim().toLowerCase() || guardian.lastName.toLowerCase() !== dto.guardianLastName.trim().toLowerCase()) {
          throw new ConflictException("Ce numéro est déjà associé à un responsable portant un autre nom.");
        }
        if (!guardian.userId) {
          const initialParentPassword = process.env.PARENT_INITIAL_PASSWORD;
          if (!initialParentPassword || initialParentPassword.length < 12) throw new ConflictException("Le mot de passe initial des parents doit être configuré côté serveur (12 caractères minimum).");
          const passwordHash = await argon2.hash(initialParentPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
          const user = await tx.user.create({ data: { email: `parent.${phoneDigits}@parents.fodefadera.local`, passwordHash, firstName: guardian.firstName, lastName: guardian.lastName, role: "PARENT", status: "ACTIVE", mustChangePassword: true } });
          guardian = await tx.guardian.update({ where: { id: guardian.id }, data: { userId: user.id } });
          parentAccountCreated = true;
        }
      }
      await tx.studentGuardian.create({ data: { studentId: student.id, guardianId: guardian.id, relation: dto.guardianRelation.trim(), isPrimary: true } });
      return { ...student, userId: studentUser.id, enrollments: [{ schoolClass, academicYear: schoolClass.academicYear, status: "ACTIVE" }], guardian: { firstName: guardian.firstName, lastName: guardian.lastName, phone: guardian.phone }, parentAccountCreated, studentAccount: { matricule, temporaryPassword: studentTemporaryPassword, mustChangePassword: true } };
    });
  }

  async updateStudent(id: string, dto: UpdateStudentDto) {
    const exists = await this.prisma.student.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException("Élève introuvable.");
    return this.prisma.student.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.birthDate ? { birthDate: new Date(dto.birthDate) } : {}),
        ...(dto.firstName ? { firstName: dto.firstName.trim() } : {}),
        ...(dto.lastName ? { lastName: dto.lastName.trim() } : {})
      }
    });
  }

  listClasses(academicYearId?: string, teacherUserId?: string) {
    return this.prisma.schoolClass.findMany({
      where: {
        ...(academicYearId ? { academicYearId } : {}),
        ...(teacherUserId ? { assignments: { some: { status: "ACTIVE", teacherProfile: { userId: teacherUserId, status: "ACTIVE" } } } } : {})
      },
      include: {
        academicYear: { select: { id: true, name: true, isCurrent: true, isClosed: true } },
        _count: { select: { enrollments: { where: { status: "ACTIVE" } } } }
      },
      orderBy: [{ level: "asc" }, { name: "asc" }]
    });
  }

  async listTeacherAssignments(userId: string) {
    return this.prisma.teacherAssignment.findMany({
      where: { status: "ACTIVE", teacherProfile: { userId, status: "ACTIVE" } },
      include: {
        schoolClass: { select: { id: true, name: true, level: true, series: true } },
        academicYear: { select: { id: true, name: true, isCurrent: true, isClosed: true } }
      },
      orderBy: [{ academicYear: { startsAt: "desc" } }, { schoolClass: { name: "asc" } }, { subject: "asc" }]
    });
  }

  async getTeacherClassRoster(classId: string, academicYearId: string, teacherUserId: string) {
    await this.assertTeacherAssignment(teacherUserId, classId, academicYearId);
    return this.prisma.student.findMany({
      where: { status: "ACTIVE", enrollments: { some: { classId, academicYearId, status: "ACTIVE" } } },
      select: { id: true, matricule: true, firstName: true, lastName: true, enrollments: { where: { classId, academicYearId, status: "ACTIVE" }, select: { schoolClass: { select: { name: true } } } } },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }]
    });
  }

  async listTimetable(classId?: string, academicYearId?: string, teacherUserId?: string) {
    return this.prisma.timetableEntry.findMany({
      where: {
        ...(classId ? { classId } : {}),
        ...(academicYearId ? { academicYearId } : {}),
        ...(teacherUserId ? { teacherAssignment: { status: "ACTIVE", teacherProfile: { userId: teacherUserId, status: "ACTIVE" } } } : {})
      },
      include: {
        schoolClass: { select: { id: true, name: true, level: true } },
        academicYear: { select: { id: true, name: true, isCurrent: true } },
        teacherAssignment: { include: { teacherProfile: { select: { firstName: true, lastName: true } } } }
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }]
    });
  }

  async createTimetableEntry(dto: CreateTimetableEntryDto) {
    if (dto.startTime >= dto.endTime) throw new BadRequestException("L'heure de fin doit être après l'heure de début.");
    const [schoolClass, year] = await Promise.all([
      this.prisma.schoolClass.findUnique({ where: { id: dto.classId } }),
      this.prisma.academicYear.findUnique({ where: { id: dto.academicYearId } })
    ]);
    if (!schoolClass || !year) throw new NotFoundException("Classe ou année scolaire introuvable.");
    if (schoolClass.academicYearId !== year.id || year.isClosed) throw new BadRequestException("Choisissez une classe de l'année scolaire ouverte correspondante.");
    const subject = dto.subject.trim();
    if (!subject) throw new BadRequestException("La matière est obligatoire.");
    let assignment: { id: string; subject: string; teacherProfileId: string } | null = null;
    if (dto.teacherAssignmentId) {
      assignment = await this.prisma.teacherAssignment.findFirst({
        where: { id: dto.teacherAssignmentId, classId: dto.classId, academicYearId: dto.academicYearId, status: "ACTIVE" },
        include: { teacherProfile: { select: { firstName: true, lastName: true } } }
      });
      if (!assignment) throw new BadRequestException("L'affectation sélectionnée ne correspond pas à cette classe et cette année.");
      if (assignment.subject.toLocaleLowerCase() !== subject.toLocaleLowerCase()) throw new BadRequestException("La matière ne correspond pas à l'affectation de l'enseignant.");
    }
    const overlaps = (start: string, end: string) => ({ startTime: { lt: end }, endTime: { gt: start } });
    const conflict = await this.prisma.timetableEntry.findFirst({
      where: {
        dayOfWeek: dto.dayOfWeek, ...overlaps(dto.startTime, dto.endTime),
        OR: [
          { classId: dto.classId, academicYearId: dto.academicYearId },
          ...(assignment ? [{ teacherAssignment: { teacherProfileId: assignment.teacherProfileId } }] : [])
        ]
      }
    });
    if (conflict) throw new ConflictException("Ce créneau chevauche déjà un cours pour la classe ou l'enseignant.");
    return this.prisma.timetableEntry.create({
      data: { classId: dto.classId, academicYearId: dto.academicYearId, dayOfWeek: dto.dayOfWeek, startTime: dto.startTime, endTime: dto.endTime, subject, teacherAssignmentId: assignment?.id, room: dto.room?.trim() || null },
      include: { schoolClass: { select: { id: true, name: true } }, teacherAssignment: { include: { teacherProfile: { select: { firstName: true, lastName: true } } } } }
    });
  }

  async deleteTimetableEntry(id: string) {
    const entry = await this.prisma.timetableEntry.findUnique({ where: { id }, include: { academicYear: { select: { isClosed: true } } } });
    if (!entry) throw new NotFoundException("Créneau introuvable.");
    if (entry.academicYear.isClosed) throw new BadRequestException("L'année scolaire est clôturée.");
    await this.prisma.timetableEntry.delete({ where: { id } });
    return { deleted: true };
  }

  async listAllTeacherAssignments() {
    return this.prisma.teacherAssignment.findMany({
      include: {
        teacherProfile: { select: { id: true, firstName: true, lastName: true } },
        schoolClass: { select: { id: true, name: true, level: true } },
        academicYear: { select: { id: true, name: true, isCurrent: true, isClosed: true } }
      },
      orderBy: [{ academicYear: { startsAt: "desc" } }, { teacherProfile: { lastName: "asc" } }, { schoolClass: { name: "asc" } }, { subject: "asc" }]
    });
  }

  async updateTeacherAssignment(id: string, input: { subject?: string; status?: "ACTIVE" | "INACTIVE" }) {
    const current = await this.prisma.teacherAssignment.findUnique({ where: { id }, include: { academicYear: true } });
    if (!current) throw new NotFoundException("Affectation introuvable.");
    if (current.academicYear.isClosed) throw new BadRequestException("Une année clôturée ne peut plus être modifiée.");
    const subject = input.subject?.trim();
    if (input.subject !== undefined && !subject) throw new BadRequestException("La matière ne peut pas être vide.");
    if (input.status !== undefined && !["ACTIVE", "INACTIVE"].includes(input.status)) throw new BadRequestException("Statut d'affectation invalide.");
    return this.prisma.teacherAssignment.update({
      where: { id },
      data: { ...(subject ? { subject } : {}), ...(input.status ? { status: input.status } : {}) },
      include: {
        teacherProfile: { select: { id: true, firstName: true, lastName: true } },
        schoolClass: { select: { id: true, name: true, level: true } },
        academicYear: { select: { id: true, name: true } }
      }
    });
  }

  async assignTeacher(input: { teacherProfileId: string; classId: string; academicYearId: string; subject: string }) {
    const subject = input.subject?.trim();
    if (!subject) throw new BadRequestException("La matière est obligatoire.");
    const [teacher, schoolClass, year] = await Promise.all([
      this.prisma.teacherProfile.findUnique({ where: { id: input.teacherProfileId } }),
      this.prisma.schoolClass.findUnique({ where: { id: input.classId } }),
      this.prisma.academicYear.findUnique({ where: { id: input.academicYearId } })
    ]);
    if (!teacher || teacher.status !== "ACTIVE") throw new NotFoundException("Enseignant actif introuvable.");
    if (!schoolClass || !year) throw new NotFoundException("Classe ou année scolaire introuvable.");
    if (schoolClass.academicYearId !== year.id) throw new BadRequestException("La classe ne correspond pas à l'année scolaire sélectionnée.");
    if (year.isClosed) throw new BadRequestException("Impossible d'affecter un enseignant à une année clôturée.");
    try {
      return await this.prisma.teacherAssignment.create({
        data: { teacherProfileId: teacher.id, classId: schoolClass.id, academicYearId: year.id, subject },
        include: {
          teacherProfile: { select: { id: true, firstName: true, lastName: true } },
          schoolClass: { select: { id: true, name: true, level: true } },
          academicYear: { select: { id: true, name: true } }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ConflictException("Cette affectation existe déjà.");
      throw error;
    }
  }

  private async assertTeacherAssignment(userId: string, classId: string, academicYearId: string, subject?: string) {
    const assignment = await this.prisma.teacherAssignment.findFirst({
      where: {
        status: "ACTIVE", classId, academicYearId,
        ...(subject ? { subject: { equals: subject.trim(), mode: "insensitive" } } : {}),
        teacherProfile: { userId, status: "ACTIVE" }
      },
      select: { id: true }
    });
    if (!assignment) throw new ForbiddenException("Cette classe ou cette matière ne fait pas partie de vos affectations.");
  }

  async createClass(dto: CreateClassDto) {
    const year = await this.prisma.academicYear.findUnique({ where: { id: dto.academicYearId } });
    if (!year) throw new NotFoundException("Année scolaire introuvable.");
    if (year.isClosed) throw new BadRequestException("Cette année scolaire est clôturée.");
    try {
      return await this.prisma.schoolClass.create({
        data: {
          name: dto.name.trim(),
          level: dto.level.trim(),
          series: dto.series?.trim(),
          academicYearId: dto.academicYearId
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Cette classe existe déjà pour cette année scolaire.");
      }
      throw error;
    }
  }

  listAcademicYears() {
    return this.prisma.academicYear.findMany({
      orderBy: { startsAt: "desc" },
      include: { _count: { select: { classes: true, enrollments: true } } }
    });
  }

  async createAcademicYear(dto: CreateAcademicYearDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (startsAt >= endsAt) {
      throw new BadRequestException("La date de fin doit être postérieure à la date de début.");
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (dto.isCurrent) {
          await tx.academicYear.updateMany({ data: { isCurrent: false } });
        }
        return tx.academicYear.create({
          data: {
            name: dto.name.trim(),
            startsAt,
            endsAt,
            isCurrent: dto.isCurrent ?? false
          }
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Cette année scolaire existe déjà.");
      }
      throw error;
    }
  }

  async bulkTransitionStudents(input: { sourceClassId: string; targetYearId: string; promotedClassId: string; repeatedClassId?: string; promotedStudentIds: string[]; repeatedStudentIds: string[] }) {
    const promotedIds = [...new Set(input.promotedStudentIds || [])];
    const repeatedIds = [...new Set(input.repeatedStudentIds || [])];
    if (!input.sourceClassId || !input.targetYearId || !input.promotedClassId || promotedIds.length + repeatedIds.length === 0) throw new BadRequestException("Sélectionnez la classe, l’année suivante et au moins un élève.");
    if (promotedIds.some(id => repeatedIds.includes(id))) throw new BadRequestException("Un élève ne peut pas être à la fois admis et redoublant.");
    const [sourceClass, promotedClass, repeatedClass, targetYear] = await Promise.all([
      this.prisma.schoolClass.findUnique({ where: { id: input.sourceClassId }, include: { academicYear: true } }),
      this.prisma.schoolClass.findUnique({ where: { id: input.promotedClassId } }),
      input.repeatedClassId ? this.prisma.schoolClass.findUnique({ where: { id: input.repeatedClassId } }) : Promise.resolve(null),
      this.prisma.academicYear.findUnique({ where: { id: input.targetYearId } })
    ]);
    if (!sourceClass || !targetYear || !promotedClass) throw new NotFoundException("Classe ou année scolaire introuvable.");
    if (targetYear.isClosed || targetYear.id === sourceClass.academicYearId) throw new BadRequestException("Choisissez une nouvelle année scolaire ouverte.");
    if (promotedClass.academicYearId !== targetYear.id || (repeatedIds.length && (!repeatedClass || repeatedClass.academicYearId !== targetYear.id))) throw new BadRequestException("Les classes de destination doivent appartenir à la nouvelle année scolaire.");
    if (repeatedIds.length && !input.repeatedClassId) throw new BadRequestException("Choisissez la classe de redoublement.");
    const allIds = [...promotedIds, ...repeatedIds];
    const current = await this.prisma.enrollment.findMany({ where: { studentId: { in: allIds }, classId: sourceClass.id, academicYearId: sourceClass.academicYearId, status: "ACTIVE" }, select: { studentId: true } });
    if (current.length !== allIds.length) throw new BadRequestException("Certains élèves ne sont pas inscrits activement dans la classe de départ.");
    return this.prisma.$transaction(async tx => {
      await tx.enrollment.updateMany({ where: { studentId: { in: allIds }, classId: sourceClass.id, academicYearId: sourceClass.academicYearId, status: "ACTIVE" }, data: { status: "COMPLETED" } });
      const next = [...promotedIds.map(studentId => ({ studentId, academicYearId: targetYear.id, classId: promotedClass.id, status: "ACTIVE" as const })), ...repeatedIds.map(studentId => ({ studentId, academicYearId: targetYear.id, classId: input.repeatedClassId!, status: "ACTIVE" as const }))];
      await tx.enrollment.createMany({ data: next });
      return { processed: next.length, promoted: promotedIds.length, repeated: repeatedIds.length, targetYear: targetYear.name };
    });
  }

  async createEnrollment(dto: CreateEnrollmentDto) {
    const [student, year, schoolClass] = await Promise.all([
      this.prisma.student.findUnique({ where: { id: dto.studentId }, select: { id: true, status: true } }),
      this.prisma.academicYear.findUnique({ where: { id: dto.academicYearId } }),
      this.prisma.schoolClass.findUnique({ where: { id: dto.classId } })
    ]);
    if (!student || student.status !== "ACTIVE") throw new NotFoundException("Élève actif introuvable.");
    if (!year) throw new NotFoundException("Année scolaire introuvable.");
    if (!schoolClass) throw new NotFoundException("Classe introuvable.");
    if (year.isClosed) throw new BadRequestException("Impossible d'inscrire dans une année clôturée.");
    if (schoolClass.academicYearId !== year.id) {
      throw new BadRequestException("La classe sélectionnée n'appartient pas à cette année scolaire.");
    }
    try {
      return await this.prisma.enrollment.create({
        data: {
          studentId: student.id,
          academicYearId: year.id,
          classId: schoolClass.id,
          status: "ACTIVE"
        },
        include: {
          student: { select: { id: true, matricule: true, firstName: true, lastName: true } },
          schoolClass: { select: { id: true, name: true, level: true } },
          academicYear: { select: { id: true, name: true } }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Cet élève possède déjà une inscription pour cette année scolaire.");
      }
      throw error;
    }
  }

  async listFinance(classId?: string) {
    const fees = await this.prisma.schoolFee.findMany({ where: classId ? { classId } : undefined, include: { academicYear: { select: { name: true } }, schoolClass: { select: { name: true, level: true, _count: { select: { enrollments: { where: { status: "ACTIVE" } } } } } }, payments: { select: { amount: true } } }, orderBy: [{ dueDate: "asc" }, { label: "asc" }] });
    const students = await this.prisma.student.findMany({ where: { status: "ACTIVE", ...(classId ? { enrollments: { some: { classId, status: "ACTIVE" } } } : {}) }, select: { id: true, matricule: true, firstName: true, lastName: true, payments: { include: { fee: { select: { id: true, label: true, amount: true, academicYear: { select: { name: true } } } } }, orderBy: { paidAt: "desc" } }, grades: { orderBy: { recordedAt: "desc" } }, attendance: { orderBy: { date: "desc" }, take: 100 } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], take: 500 });
    return { fees: fees.map(f => { const perStudentAmount=Number(f.amount);const paidAmount=f.payments.reduce((sum,p)=>sum+Number(p.amount),0);const amount=perStudentAmount*f.schoolClass._count.enrollments;return { ...f, perStudentAmount, amount, paidAmount, remaining: Math.max(0,amount-paidAmount) }; }), students };
  }

  async createSchoolFee(dto: CreateSchoolFeeDto) {
    const [year, schoolClass] = await Promise.all([this.prisma.academicYear.findUnique({where:{id:dto.academicYearId}}),this.prisma.schoolClass.findUnique({where:{id:dto.classId}})]);
    if (!year || !schoolClass) throw new NotFoundException("Année ou classe introuvable.");
    if (year.isClosed || schoolClass.academicYearId !== year.id) throw new BadRequestException("Choisissez une classe d'une année scolaire ouverte.");
    return this.prisma.schoolFee.create({data:{label:dto.label.trim(),amount:dto.amount,dueDate:new Date(dto.dueDate),academicYearId:year.id,classId:schoolClass.id}});
  }

  async recordPayment(dto: CreatePaymentDto) {
    const [student,fee] = await Promise.all([this.prisma.student.findUnique({where:{id:dto.studentId}}),this.prisma.schoolFee.findUnique({where:{id:dto.feeId},include:{schoolClass:true}})]);
    if (!student || !fee) throw new NotFoundException("Élève ou échéance introuvable.");
    const enrollment = await this.prisma.enrollment.findFirst({where:{studentId:student.id,classId:fee.classId,academicYearId:fee.academicYearId,status:"ACTIVE"}});
    if (!enrollment) throw new BadRequestException("Cet élève n'est pas inscrit dans la classe concernée par cette échéance.");
    const alreadyPaid = await this.prisma.studentPayment.aggregate({where:{studentId:student.id,feeId:fee.id},_sum:{amount:true}});
    const remaining = Number(fee.amount)-Number(alreadyPaid._sum.amount ?? 0);
    if (dto.amount > remaining + 0.001) throw new BadRequestException("Le montant dépasse le solde restant.");
    const receiptNumber = "FDF-REC-" + new Date().getFullYear() + "-" + randomUUID().replace(/-/g,"").slice(0,8).toUpperCase();
    return this.prisma.studentPayment.create({data:{studentId:student.id,feeId:fee.id,amount:dto.amount,method:dto.method.trim(),receiptNumber},include:{student:{select:{matricule:true,firstName:true,lastName:true}},fee:{select:{label:true,amount:true}}}});
  }


  async getClassRoster(classId: string) {
    const schoolClass = await this.prisma.schoolClass.findUnique({ where: { id: classId }, include: { academicYear: { select: { name: true } } } });
    if (!schoolClass) throw new NotFoundException("Classe introuvable.");
    const enrollments = await this.prisma.enrollment.findMany({ where: { classId, status: "ACTIVE" }, include: { student: { select: { matricule: true, firstName: true, lastName: true, gender: true, birthDate: true, phone: true } } }, orderBy: [{ student: { lastName: "asc" } }, { student: { firstName: "asc" } }], take: 2000 });
    return { schoolClass: { id: schoolClass.id, name: schoolClass.name, level: schoolClass.level, series: schoolClass.series, academicYear: schoolClass.academicYear.name }, students: enrollments.map(e => e.student) };
  }

  async listCashRegister(from?: string, to?: string) {
    const dateFilter = from || to ? { gte: from ? new Date(from) : undefined, lte: to ? new Date(to + "T23:59:59.999Z") : undefined } : undefined;
    const [payments, movements] = await Promise.all([
      this.prisma.studentPayment.findMany({ where: dateFilter ? { paidAt: dateFilter } : undefined, include: { student: { select: { matricule: true, firstName: true, lastName: true } }, fee: { select: { label: true, schoolClass: { select: { name: true } } } } }, orderBy: { paidAt: "desc" }, take: 2000 }),
      this.prisma.cashMovement.findMany({ where: dateFilter ? { occurredAt: dateFilter } : undefined, include: { createdBy: { select: { firstName: true, lastName: true } } }, orderBy: { occurredAt: "desc" }, take: 2000 })
    ]);
    const entries = [
      ...payments.map(p => ({ id: p.id, date: p.paidAt, direction: "IN", category: "Paiement scolaire", description: p.student.lastName + " " + p.student.firstName + " · " + p.fee.label + " · " + p.fee.schoolClass.name, amount: Number(p.amount), method: p.method, reference: p.receiptNumber, source: "PAIEMENT" })),
      ...movements.map(m => ({ id: m.id, date: m.occurredAt, direction: m.direction, category: m.category, description: m.description, amount: Number(m.amount), method: m.method, reference: m.reference, source: "CAISSE", createdBy: m.createdBy.firstName + " " + m.createdBy.lastName }))
    ].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const totalIn = entries.filter(e => e.direction === "IN").reduce((s,e) => s + e.amount, 0);
    const totalOut = entries.filter(e => e.direction === "OUT").reduce((s,e) => s + e.amount, 0);
    return { entries, totalIn, totalOut, balance: totalIn - totalOut };
  }

  async createCashMovement(dto: { direction: "IN" | "OUT"; category: string; description: string; amount: number; method: string; reference?: string; occurredAt?: string }, userId: string) {
    if (!dto.category?.trim() || !dto.description?.trim() || !dto.method?.trim() || !Number.isFinite(dto.amount) || dto.amount <= 0) throw new BadRequestException("Renseignez une catégorie, un motif, un mode de paiement et un montant positif.");
    if (!["IN", "OUT"].includes(dto.direction)) throw new BadRequestException("Type de mouvement invalide.");
    return this.prisma.cashMovement.create({ data: { direction: dto.direction, category: dto.category.trim(), description: dto.description.trim(), amount: new Prisma.Decimal(dto.amount), method: dto.method.trim(), reference: dto.reference?.trim() || null, occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(), createdById: userId } });
  }

  async listUnlinkedStudentAccounts() {
    return this.prisma.user.findMany({
      where: { role: "ELEVE", status: "ACTIVE", studentProfile: null },
      select: { id: true, email: true, firstName: true, lastName: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 300
    });
  }

  async getStudentPortal(userId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      include: {
        enrollments: { where: { status: "ACTIVE" }, include: { academicYear: { select: { id: true, name: true, isCurrent: true } }, schoolClass: { include: { timetable: { include: { teacherAssignment: { include: { teacherProfile: { select: { firstName: true, lastName: true } } } } } }, fees: { select: { id: true, label: true, amount: true, dueDate: true, academicYearId: true } } } } } },
        payments: { include: { fee: { select: { id: true, label: true, amount: true } } }, orderBy: { paidAt: "desc" }, take: 100 },
        grades: { orderBy: { recordedAt: "desc" }, take: 100 },
        attendance: { orderBy: { date: "desc" }, take: 100 }
      }
    });
    if (!student || student.status !== "ACTIVE") throw new NotFoundException("Aucun dossier élève actif n'est associé à ce compte. Contactez le secrétariat.");
    return {
      student: { id: student.id, matricule: student.matricule, firstName: student.firstName, lastName: student.lastName },
      enrollments: student.enrollments,
      grades: student.grades,
      attendance: student.attendance,
      payments: student.payments
    };
  }

  async linkStudentAccount(studentId: string, userId: string) {
    const [student, user] = await Promise.all([
      this.prisma.student.findUnique({ where: { id: studentId }, select: { id: true, userId: true } }),
      this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, status: true, studentProfile: { select: { id: true } } } })
    ]);
    if (!student) throw new NotFoundException("Dossier élève introuvable.");
    if (!user || user.role !== "ELEVE" || user.status !== "ACTIVE") throw new BadRequestException("Le compte doit être un compte Élève actif.");
    if (student.userId && student.userId !== userId) throw new ConflictException("Ce dossier est déjà associé à un autre compte.");
    if (user.studentProfile && user.studentProfile.id !== studentId) throw new ConflictException("Ce compte est déjà associé à un autre dossier élève.");
    return this.prisma.student.update({ where: { id: studentId }, data: { userId }, select: { id: true, matricule: true, firstName: true, lastName: true, userId: true } });
  }

  async createStudentAccount(studentId: string) {
    const student = await this.prisma.student.findUnique({ where: { id: studentId }, select: { id: true, matricule: true, firstName: true, lastName: true, userId: true, status: true } });
    if (!student || student.status !== "ACTIVE") throw new NotFoundException("Dossier élève actif introuvable.");
    if (student.userId) throw new ConflictException("Un compte est déjà associé à cet élève.");
    const temporaryPassword = randomBytes(18).toString("base64url");
    const passwordHash = await argon2.hash(temporaryPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    const email = `student.${student.matricule.toLowerCase()}@eleves.fodefadera.local`;
    try {
      const user = await this.prisma.$transaction(async tx => {
        const created = await tx.user.create({ data: { email, passwordHash, firstName: student.firstName, lastName: student.lastName, role: "ELEVE", status: "ACTIVE", mustChangePassword: true } });
        await tx.student.update({ where: { id: student.id }, data: { userId: created.id } });
        return created;
      });
      return { matricule: student.matricule, temporaryPassword, mustChangePassword: true, accountId: user.id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ConflictException("Un compte existe déjà pour cet élève.");
      throw error;
    }
  }

  async getParentPortal(userId: string) {
    const guardian = await this.prisma.guardian.findUnique({
      where: { userId },
      include: {
        students: {
          include: {
            student: {
              include: {
                enrollments: {
                  where: { status: "ACTIVE" },
                  include: {
                    academicYear: true,
                    schoolClass: {
                      include: {
                        timetable: {
                          include: { teacherAssignment: { include: { teacherProfile: { select: { firstName: true, lastName: true } } } } }
                        },
                        fees: { select: { id: true, label: true, amount: true, dueDate: true, academicYearId: true } }
                      }
                    }
                  }
                },
                payments: { include: { fee: { include: { academicYear: true } } }, orderBy: { paidAt: "desc" } },
                grades: { orderBy: { recordedAt: "desc" } },
                attendance: { orderBy: { date: "desc" }, take: 100 }
              }
            }
          }
        }
      }
    });
    if (!guardian) throw new NotFoundException("Profil parent introuvable.");
    return { parent: { firstName: guardian.firstName, lastName: guardian.lastName, phone: guardian.phone }, children: guardian.students.map(link => ({ relation: link.relation, student: { id: link.student.id, matricule: link.student.matricule, firstName: link.student.firstName, lastName: link.student.lastName, enrollments: link.student.enrollments, payments: link.student.payments, grades: link.student.grades, attendance: link.student.attendance } })) };
  }

  listGuardians(q?: string) {
    const search = q?.trim();
    return this.prisma.guardian.findMany({
      where: search ? {
        OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { phone: { contains: search } },
          { email: { contains: search, mode: "insensitive" } }
        ]
      } : undefined,
      include: {
        students: {
          include: {
            student: { select: { id: true, matricule: true, firstName: true, lastName: true } }
          }
        }
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 200
    });
  }

  async createGuardian(dto: CreateGuardianDto) {
    const student = await this.prisma.student.findUnique({
      where: { id: dto.studentId },
      select: { id: true, status: true }
    });
    if (!student || student.status !== "ACTIVE") {
      throw new NotFoundException("Élève actif introuvable.");
    }

    return this.prisma.$transaction(async (tx) => {
      const guardian = await tx.guardian.create({
        data: {
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          phone: dto.phone.trim(),
          email: dto.email?.trim().toLowerCase(),
          address: dto.address?.trim()
        }
      });
      await tx.studentGuardian.create({
        data: {
          studentId: student.id,
          guardianId: guardian.id,
          relation: dto.relation.trim(),
          isPrimary: dto.isPrimary ?? false
        }
      });
      return {
        ...guardian,
        students: [{
          relation: dto.relation.trim(),
          isPrimary: dto.isPrimary ?? false,
          student
        }]
      };
    });
  }


  listStaff(q?: string) {
    const search = q?.trim();
    return this.prisma.staffProfile.findMany({
      where: {
        status: { not: "ARCHIVED" },
        ...(search ? { OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { phone: { contains: search } },
          { email: { contains: search, mode: "insensitive" } },
          { employeeNumber: { contains: search, mode: "insensitive" } },
          { jobTitle: { contains: search, mode: "insensitive" } }
        ] } : {})
      },
      select: { id: true, userId: true, employeeNumber: true, firstName: true, lastName: true, email: true, phone: true, jobTitle: true, hiredAt: true, status: true, createdAt: true, user: { select: { role: true, mustChangePassword: true } } },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 500
    });
  }

  async listStaffAccounts() {
    const [staff, teachers] = await Promise.all([
      this.prisma.staffProfile.findMany({ include: { user: { select: { id: true, email: true, role: true, status: true, mustChangePassword: true } } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
      this.prisma.teacherProfile.findMany({ include: { user: { select: { id: true, email: true, role: true, status: true, mustChangePassword: true } } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] })
    ]);
    return [
      ...staff.map(item => ({ id: item.user.id, profileId: item.id, category: "Personnel", firstName: item.firstName, lastName: item.lastName, email: item.user.email, role: item.user.role, status: item.user.status, mustChangePassword: item.user.mustChangePassword })),
      ...teachers.map(item => ({ id: item.user?.id ?? null, profileId: item.id, category: "Enseignant", firstName: item.firstName, lastName: item.lastName, email: item.user?.email ?? item.email, role: item.user?.role ?? "ENSEIGNANT", status: item.user?.status ?? item.status, mustChangePassword: item.user?.mustChangePassword ?? false }))
    ];
  }

  async updateStaffAccountEmail(userId: string, emailValue: string) {
    const email = emailValue.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException("Adresse e-mail invalide.");
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!user || !["ENSEIGNANT", "FINANCIER", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "BIBLIOTHECAIRE"].includes(user.role)) throw new NotFoundException("Compte du personnel introuvable.");
    try {
      return await this.prisma.$transaction(async tx => {
        const updated = await tx.user.update({ where: { id: userId }, data: { email }, select: { id: true, email: true, role: true } });
        await tx.staffProfile.updateMany({ where: { userId }, data: { email } });
        await tx.teacherProfile.updateMany({ where: { userId }, data: { email } });
        return updated;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ConflictException("Cette adresse e-mail est déjà utilisée.");
      throw error;
    }
  }

  async resetStaffAccountPassword(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!user || !["ENSEIGNANT", "FINANCIER", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "BIBLIOTHECAIRE"].includes(user.role)) throw new NotFoundException("Compte du personnel introuvable.");
    const temporaryPassword = randomBytes(18).toString("base64url");
    const passwordHash = await argon2.hash(temporaryPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash, mustChangePassword: true } });
    return { temporaryPassword, mustChangePassword: true };
  }

  async createStaff(dto: { firstName: string; lastName: string; email: string; phone: string; jobTitle: string; role: string; employeeNumber?: string; hiredAt?: string }) {
    const email = dto.email.trim().toLowerCase();
    const temporaryPassword = randomBytes(15).toString("base64url");
    const passwordHash = await argon2.hash(temporaryPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    try {
      const staff = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({ data: {
          email, passwordHash, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(),
          role: dto.role as UserRole, status: "ACTIVE", mustChangePassword: true
        } });
        const profile = await tx.staffProfile.create({ data: {
          userId: user.id, email, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(),
          phone: dto.phone.trim(), jobTitle: dto.jobTitle.trim(),
          employeeNumber: dto.employeeNumber?.trim() || undefined,
          hiredAt: dto.hiredAt ? new Date(dto.hiredAt) : undefined
        } });
        return { ...profile, role: user.role, accountCreated: true, mustChangePassword: true };
      });
      return { ...staff, temporaryPassword };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Cet e-mail ou ce matricule est déjà utilisé.");
      }
      throw error;
    }
  }

  async updateStaff(id: string, dto: { firstName?: string; lastName?: string; phone?: string; jobTitle?: string; role?: string; status?: "ACTIVE" | "INACTIVE"; employeeNumber?: string }) {
    const existing = await this.prisma.staffProfile.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Dossier du personnel introuvable.");
    try {
      return await this.prisma.$transaction(async (tx) => {
        const data = {
          ...(dto.firstName !== undefined ? { firstName: dto.firstName.trim() } : {}),
          ...(dto.lastName !== undefined ? { lastName: dto.lastName.trim() } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
          ...(dto.jobTitle !== undefined ? { jobTitle: dto.jobTitle.trim() } : {}),
          ...(dto.employeeNumber !== undefined ? { employeeNumber: dto.employeeNumber.trim() || null } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {})
        };
        const profile = await tx.staffProfile.update({ where: { id }, data, select: { id: true, userId: true, employeeNumber: true, firstName: true, lastName: true, email: true, phone: true, jobTitle: true, hiredAt: true, status: true } });
        const userData = {
          ...(dto.firstName !== undefined ? { firstName: dto.firstName.trim() } : {}),
          ...(dto.lastName !== undefined ? { lastName: dto.lastName.trim() } : {}),
          ...(dto.role !== undefined ? { role: dto.role as UserRole } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {})
        };
        const user = await tx.user.update({ where: { id: existing.userId }, data: userData, select: { role: true, status: true } });
        return { ...profile, role: user.role, accountCreated: true };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ConflictException("Ce matricule est déjà utilisé.");
      throw error;
    }
  }

  listTeachers(q?: string) {
    const search = q?.trim();
    return this.prisma.teacherProfile.findMany({
      where: {
        ...(search ? { OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { phone: { contains: search } },
          { email: { contains: search, mode: "insensitive" } },
          { employeeNumber: { contains: search, mode: "insensitive" } }
        ] } : {}),
        status: { not: "ARCHIVED" }
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 300
    });
  }

  async createTeacher(dto: CreateTeacherDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        let userId: string | undefined;
        const email = dto.email?.trim().toLowerCase();
        if (email) {
          const initialPassword = process.env.STAFF_INITIAL_PASSWORD;
          if (!initialPassword || initialPassword.length < 12) throw new ConflictException("Le mot de passe initial du personnel doit être configuré côté serveur (12 caractères minimum).");
          const passwordHash = await argon2.hash(initialPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
          const user = await tx.user.create({ data: { email, passwordHash, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(), role: "ENSEIGNANT", status: "ACTIVE", mustChangePassword: true } });
          userId = user.id;
        }
        const teacher = await tx.teacherProfile.create({
          data: {
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            email,
            phone: dto.phone.trim(),
            employeeNumber: dto.employeeNumber?.trim() || undefined,
            specialty: dto.specialty?.trim(),
            hiredAt: dto.hiredAt ? new Date(dto.hiredAt) : undefined,
            userId
          }
        });
        return { ...teacher, accountCreated: Boolean(userId), initialPasswordChangeRequired: Boolean(userId) };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Cet e-mail ou ce numéro matricule est déjà utilisé.");
      }
      throw error;
    }
  }


  async recordGrade(dto: { studentId: string; classId: string; academicYearId: string; subject: string; assessment: string; score: number; maxScore?: number; coefficient?: number; term: string; comment?: string }, teacherUserId?: string) {
    const subject = dto.subject?.trim(), term = dto.term?.trim(), assessment = dto.assessment?.trim();
    if (!subject || !term || !assessment) throw new BadRequestException("La matière, la période et le type d'évaluation sont obligatoires.");
    if (teacherUserId) {
      await this.assertTeacherAssignment(teacherUserId, dto.classId, dto.academicYearId, subject);
      if (!/^(Devoir [1-3]|Composition)$/.test(assessment)) throw new BadRequestException("Choisissez Devoir 1, Devoir 2, Devoir 3 ou Composition.");
    }
    const [student, schoolClass, year, enrollment] = await Promise.all([
      this.prisma.student.findUnique({ where: { id: dto.studentId } }),
      this.prisma.schoolClass.findUnique({ where: { id: dto.classId } }),
      this.prisma.academicYear.findUnique({ where: { id: dto.academicYearId } }),
      this.prisma.enrollment.findFirst({ where: { studentId: dto.studentId, classId: dto.classId, academicYearId: dto.academicYearId, status: "ACTIVE" } })
    ]);
    if (!student || !schoolClass || !year) throw new NotFoundException("Élève, classe ou année introuvable.");
    if (schoolClass.academicYearId !== year.id || !enrollment) throw new BadRequestException("L'élève n'est pas inscrit dans cette classe pour cette année.");
    if (year.isClosed) throw new BadRequestException("Impossible de modifier les notes d'une année clôturée.");
    const max = dto.maxScore ?? 20;
    if (dto.score < 0 || max <= 0 || dto.score > max || (dto.coefficient ?? 1) <= 0) throw new BadRequestException("La note, le barème ou le coefficient est invalide.");
    if (teacherUserId) {
      const scope = { classId: schoolClass.id, academicYearId: year.id, subject: { equals: subject, mode: "insensitive" as const }, term };
      const existing = await this.prisma.studentGrade.findMany({ where: scope, distinct: ["assessment"], select: { assessment: true } });
      const names = new Set(existing.map(row => row.assessment));
      if (!names.has(assessment) && assessment === "Composition" && names.has("Composition")) throw new ConflictException("La composition unique existe déjà pour cette matière et cette période.");
      if (!names.has(assessment) && assessment.startsWith("Devoir ")) {
        const count = [...names].filter(name => /^Devoir [1-3]$/.test(name)).length;
        if (count >= 3) throw new ConflictException("La limite de trois devoirs est atteinte pour cette matière et cette période.");
        if (assessment !== "Devoir " + (count + 1)) throw new BadRequestException("Les devoirs doivent être créés dans l'ordre.");
      }
      const duplicate = await this.prisma.studentGrade.findFirst({ where: { studentId: student.id, ...scope, assessment } });
      if (duplicate) throw new ConflictException("Une note existe déjà pour cet élève et cette évaluation.");
    }
    return this.prisma.studentGrade.create({ data: { studentId: student.id, classId: schoolClass.id, academicYearId: year.id, subject, assessment, score: dto.score, maxScore: max, coefficient: dto.coefficient ?? 1, term, comment: dto.comment?.trim() } });
  }

  async listGrades(studentId?: string, classId?: string, academicYearId?: string, teacherUserId?: string) {
    const assignments = teacherUserId ? await this.prisma.teacherAssignment.findMany({ where: { status: "ACTIVE", teacherProfile: { userId: teacherUserId, status: "ACTIVE" }, ...(classId ? { classId } : {}), ...(academicYearId ? { academicYearId } : {}) }, select: { classId: true, academicYearId: true, subject: true } }) : null;
    return this.prisma.studentGrade.findMany({
      where: { ...(studentId ? { studentId } : {}), ...(classId ? { classId } : {}), ...(academicYearId ? { academicYearId } : {}), ...(teacherUserId ? { OR: (assignments || []).map(a => ({ classId: a.classId, academicYearId: a.academicYearId, subject: { equals: a.subject, mode: "insensitive" as const } })) } : {}) },
      include: { student: { select: { matricule: true, firstName: true, lastName: true } }, schoolClass: { select: { name: true } }, academicYear: { select: { name: true } } },
      orderBy: [{ term: "asc" }, { subject: "asc" }, { recordedAt: "desc" }]
    });
  }

  private parseSchoolDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) throw new BadRequestException("Date invalide.");
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new BadRequestException("Date invalide.");
    return date;
  }

  private assertDateInAcademicYear(date: string, startsAt: Date, endsAt: Date) {
    const firstDay = startsAt.toISOString().slice(0, 10);
    const lastDay = endsAt.toISOString().slice(0, 10);
    if (date < firstDay || date > lastDay) throw new BadRequestException("La date ne correspond pas à l'année scolaire sélectionnée.");
  }

  async getAttendanceRoster(classId: string, academicYearId: string, dateValue: string, teacherUserId?: string) {
    const date = this.parseSchoolDate(dateValue);
    const [schoolClass, year] = await Promise.all([
      this.prisma.schoolClass.findUnique({ where: { id: classId } }),
      this.prisma.academicYear.findUnique({ where: { id: academicYearId } })
    ]);
    if (!schoolClass || !year) throw new NotFoundException("Classe ou année scolaire introuvable.");
    if (schoolClass.academicYearId !== year.id) throw new BadRequestException("La classe ne correspond pas à l'année scolaire sélectionnée.");
    this.assertDateInAcademicYear(dateValue, year.startsAt, year.endsAt);
    if (teacherUserId) await this.assertTeacherAssignment(teacherUserId, classId, academicYearId);

    const students = await this.prisma.student.findMany({
      where: { status: "ACTIVE", enrollments: { some: { classId, academicYearId, status: "ACTIVE" } } },
      select: {
        id: true,
        matricule: true,
        firstName: true,
        lastName: true,
        attendance: {
          where: { classId, academicYearId, date },
          select: { status: true, reason: true },
          take: 1
        }
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }]
    });

    return students.map(({ attendance, ...student }) => ({
      ...student,
      status: attendance[0]?.status ?? "",
      reason: attendance[0]?.reason ?? "",
      recorded: attendance.length > 0
    }));
  }

  async recordAttendanceBulk(dto: BulkAttendanceDto, teacherUserId?: string) {
    const date = this.parseSchoolDate(dto.date);
    if (!dto.records?.length || dto.records.length > 500) throw new BadRequestException("La feuille doit contenir entre 1 et 500 élèves.");
    const studentIds = dto.records.map((record) => record.studentId);
    if (new Set(studentIds).size !== studentIds.length) throw new BadRequestException("Un élève apparaît plusieurs fois dans la feuille.");
    if (dto.records.some((record) => !ATTENDANCE_STATUSES.includes(record.status))) throw new BadRequestException("Statut de présence invalide.");

    return this.prisma.$transaction(async (tx) => {
      const [schoolClass, year] = await Promise.all([
        tx.schoolClass.findUnique({ where: { id: dto.classId } }),
        tx.academicYear.findUnique({ where: { id: dto.academicYearId } })
      ]);
      if (!schoolClass || !year) throw new NotFoundException("Classe ou année scolaire introuvable.");
      if (schoolClass.academicYearId !== year.id) throw new BadRequestException("La classe ne correspond pas à l'année scolaire sélectionnée.");
      if (year.isClosed) throw new BadRequestException("Cette année scolaire est clôturée.");
      this.assertDateInAcademicYear(dto.date, year.startsAt, year.endsAt);

      if (teacherUserId) {
        const assignment = await tx.teacherAssignment.findFirst({
          where: { status: "ACTIVE", classId: dto.classId, academicYearId: dto.academicYearId, teacherProfile: { userId: teacherUserId, status: "ACTIVE" } },
          select: { id: true }
        });
        if (!assignment) throw new ForbiddenException("Cette classe ne fait pas partie de vos affectations.");
      }

      const enrolled = await tx.enrollment.findMany({
        where: { studentId: { in: studentIds }, classId: dto.classId, academicYearId: dto.academicYearId, status: "ACTIVE", student: { status: "ACTIVE" } },
        select: { studentId: true }
      });
      if (enrolled.length !== studentIds.length) throw new BadRequestException("Un ou plusieurs élèves ne sont plus inscrits dans cette classe.");

      const saved = await Promise.all(dto.records.map((record: AttendanceEntryDto) => tx.attendanceRecord.upsert({
        where: { studentId_date: { studentId: record.studentId, date } },
        create: { studentId: record.studentId, classId: dto.classId, academicYearId: dto.academicYearId, date, status: record.status, reason: record.reason?.trim() || null },
        update: { classId: dto.classId, academicYearId: dto.academicYearId, status: record.status, reason: record.reason?.trim() || null }
      })));
      return { saved: saved.length, date: dto.date, classId: dto.classId, academicYearId: dto.academicYearId };
    });
  }

  async recordAttendance(dto: RecordAttendanceDto, teacherUserId?: string) {
    const date = this.parseSchoolDate(dto.date);
    await this.recordAttendanceBulk({
      classId: dto.classId,
      academicYearId: dto.academicYearId,
      date: dto.date,
      records: [{ studentId: dto.studentId, status: dto.status as (typeof ATTENDANCE_STATUSES)[number], reason: dto.reason }]
    }, teacherUserId);
    return this.prisma.attendanceRecord.findUnique({ where: { studentId_date: { studentId: dto.studentId, date } } });
  }

  async listAttendance(classId?: string, date?: string, studentId?: string, teacherUserId?: string) {
    const assignments = teacherUserId ? await this.prisma.teacherAssignment.findMany({ where: { status: "ACTIVE", teacherProfile: { userId: teacherUserId, status: "ACTIVE" }, ...(classId ? { classId } : {}) }, select: { classId: true, academicYearId: true } }) : null;
    return this.prisma.attendanceRecord.findMany({
      where: { ...(classId ? { classId } : {}), ...(studentId ? { studentId } : {}), ...(date ? { date: new Date(date) } : {}), ...(teacherUserId ? { OR: (assignments || []).map(a => ({ classId: a.classId, academicYearId: a.academicYearId })) } : {}) },
      include: { student: { select: { matricule: true, firstName: true, lastName: true } }, schoolClass: { select: { name: true } } },
      orderBy: [{ date: "desc" }, { student: { lastName: "asc" } }],
      take: 500
    });
  }

}
