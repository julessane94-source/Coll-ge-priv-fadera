CREATE TABLE "TimetableEntry" (
  "id" TEXT NOT NULL,
  "classId" TEXT NOT NULL,
  "academicYearId" TEXT NOT NULL,
  "teacherAssignmentId" TEXT,
  "dayOfWeek" INTEGER NOT NULL,
  "startTime" VARCHAR(5) NOT NULL,
  "endTime" VARCHAR(5) NOT NULL,
  "subject" TEXT NOT NULL,
  "room" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TimetableEntry_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TimetableEntry_schoolClass_fkey" FOREIGN KEY ("classId") REFERENCES "SchoolClass"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TimetableEntry_academicYear_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TimetableEntry_teacherAssignment_fkey" FOREIGN KEY ("teacherAssignmentId") REFERENCES "TeacherAssignment"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "TimetableEntry_classId_academicYearId_dayOfWeek_startTime_idx" ON "TimetableEntry"("classId", "academicYearId", "dayOfWeek", "startTime");
CREATE INDEX "TimetableEntry_teacherAssignmentId_dayOfWeek_startTime_idx" ON "TimetableEntry"("teacherAssignmentId", "dayOfWeek", "startTime");
