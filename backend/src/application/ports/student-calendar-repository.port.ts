export interface StudentCalendarTerm {
  id: string;
  termName: string;
  applicationStart: Date | string;
  applicationEnd: Date | string;
  internshipStart: Date | string;
  internshipEnd: Date | string;
}

export interface StudentCalendarHoliday {
  id: string;
  name: string;
  holidayDate: Date | string;
}

export abstract class IStudentCalendarRepository {
  abstract findStudentDepartmentId(studentId: string): Promise<string | null>;
  abstract findTerms(): Promise<StudentCalendarTerm[]>;
  abstract findHolidays(departmentId: string | null): Promise<StudentCalendarHoliday[]>;
}
