ALTER TABLE "User" ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Guardian" ADD COLUMN "userId" TEXT;
CREATE UNIQUE INDEX "Guardian_userId_key" ON "Guardian"("userId");
ALTER TABLE "Guardian" ADD CONSTRAINT "Guardian_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AcademicYear" ADD COLUMN IF NOT EXISTS "_unused" BOOLEAN;
ALTER TABLE "AcademicYear" DROP COLUMN IF EXISTS "_unused";
CREATE TABLE "SchoolFee" (
  "id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "dueDate" TIMESTAMP(3),
  "academicYearId" TEXT NOT NULL,
  "classId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SchoolFee_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "StudentPayment" (
  "id" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "feeId" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "method" TEXT NOT NULL,
  "receiptNumber" TEXT NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StudentPayment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StudentPayment_receiptNumber_key" ON "StudentPayment"("receiptNumber");
CREATE INDEX "SchoolFee_academicYearId_classId_idx" ON "SchoolFee"("academicYearId","classId");
CREATE INDEX "StudentPayment_studentId_paidAt_idx" ON "StudentPayment"("studentId","paidAt");
CREATE INDEX "StudentPayment_feeId_idx" ON "StudentPayment"("feeId");
ALTER TABLE "SchoolFee" ADD CONSTRAINT "SchoolFee_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SchoolFee" ADD CONSTRAINT "SchoolFee_classId_fkey" FOREIGN KEY ("classId") REFERENCES "SchoolClass"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentPayment" ADD CONSTRAINT "StudentPayment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentPayment" ADD CONSTRAINT "StudentPayment_feeId_fkey" FOREIGN KEY ("feeId") REFERENCES "SchoolFee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
