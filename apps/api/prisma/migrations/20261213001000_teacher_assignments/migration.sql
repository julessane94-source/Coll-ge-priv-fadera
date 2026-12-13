CREATE TABLE "TeacherAssignment" (
  "id" TEXT NOT NULL,
  "teacherProfileId" TEXT NOT NULL,
  "classId" TEXT NOT NULL,
  "academicYearId" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TeacherAssignment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TeacherAssignment_teacherProfileId_classId_academicYearId_subject_key"
  ON "TeacherAssignment"("teacherProfileId", "classId", "academicYearId", "subject");
CREATE INDEX "TeacherAssignment_teacherProfileId_academicYearId_status_idx"
  ON "TeacherAssignment"("teacherProfileId", "academicYearId", "status");
CREATE INDEX "TeacherAssignment_classId_academicYearId_subject_idx"
  ON "TeacherAssignment"("classId", "academicYearId", "subject");
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_teacherProfileId_fkey"
  FOREIGN KEY ("teacherProfileId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_classId_fkey"
  FOREIGN KEY ("classId") REFERENCES "SchoolClass"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_academicYearId_fkey"
  FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;
