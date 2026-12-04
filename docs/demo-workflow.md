# IMAS demo workflow

This walkthrough demonstrates the complete university internship lifecycle using the seeded local users.

## 1. Administrator setup

1. Sign in as `admin@example.com` with `Test1234`.
2. Review the aggregate dashboard and active-term scope.
3. Confirm departments, companies, document types, academic calendars, holidays, system settings, and announcements.
4. Create or edit a demo announcement and verify it is filtered for the target role/department.

## 2. Student application

1. Sign in as `student@example.com` with `Test1234`.
2. Open **Staj İşlemleri**, choose a company from the read-only directory, and create a draft.
3. Download the mandatory letter/application templates.
4. Upload required external documents; review each document's version and acceptance state.
5. Complete company details and dates, then submit the application to the employer/commission.

## 3. Academic commission

1. Sign in as `academic@example.com`.
2. Open the department-scoped internship queue and inspect the student's documents.
3. Accept valid documents, request a revision with a reason, or approve the application.
4. Confirm the application-form and mandatory-letter PDFs are available to the permitted roles.

## 4. Administrative SGK processing

1. Sign in as `admin_staff@example.com`.
2. Open the SGK queue for the assigned department.
3. Review the student/company identity and TC information, upload the SGK işe giriş document, and advance the valid status transition to active.

## 5. Internship and logbook

1. As the student, open the ongoing internship and add daily logs by date.
2. Confirm completed internships lock log edits and that the master/detail viewer shows one selected day at a time.

## 6. Employer evaluation

1. Generate/copy the employer evaluation link from the academic workspace.
2. Open the public token page without signing in.
3. Review the daily logs, complete all seven grade criteria, optionally attach the scanned sicil fişi, and submit.
4. Confirm the page shows the digital-signature timestamp and that the Staj Defteri includes the employer signature stamp.

## 7. Academic grading and verification

1. Return to the academic workspace, review the evaluation, and finalize the grade.
2. As the student, confirm the final grade is read-only and visible only after `GRADED`/`COMPLETED`.
3. Open the QR/public verification URL and confirm the response is masked and contains only verification-safe timeline/status information.

Mailpit at http://localhost:8035 is useful for inspecting notification-outbox messages during user creation and password-reset demos. Reset the disposable database before repeating a full lifecycle demo.
