# Modèle de domaine initial

Entités : User, Role, Permission, AcademicYear, Student, Guardian, StudentGuardian, Enrollment, Class, Level, Series, Subject, Teacher, TeacherAssignment, Timetable, TimetableSlot, Attendance, DisciplinaryRecord, Assessment, Grade, ReportCard, ReportCardVersion, Fee, Invoice, Payment, PaymentAllocation, LibraryItem, Loan, Announcement, Notification, Document et AuditLog.

## Invariants
- Un élève possède une identité permanente et plusieurs inscriptions possibles ; au plus une inscription active par année scolaire.
- Un responsable peut être lié à plusieurs élèves et un élève à plusieurs responsables.
- Notes et présences sont liées à l'inscription concernée.
- Paiements avec référence unique et clé d'idempotence.
- Un bulletin publié est versionné, daté et attribué ; toute correction crée une nouvelle version et un audit.
- Une année clôturée n'accepte plus de modification ordinaire.
- Les éléments comptables publiés sont annulés ou corrigés de manière traçable, jamais effacés silencieusement.

## À valider
Barème sénégalais exact, coefficients par niveau/série, règles de passage, frais, échéanciers, remises, bourses, archivage et modèles de bulletins.