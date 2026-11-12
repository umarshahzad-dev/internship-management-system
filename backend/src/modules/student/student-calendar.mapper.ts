import type {
  StudentCalendarHoliday,
  StudentCalendarTerm,
} from '../../application/ports/student-calendar-repository.port';

export function mapStudentCalendarTerm(term: StudentCalendarTerm) {
  return {
    id: term.id,
    termName: term.termName,
    applicationStart: new Date(term.applicationStart).toISOString().slice(0, 10),
    applicationEnd: new Date(term.applicationEnd).toISOString().slice(0, 10),
    internshipStart: new Date(term.internshipStart).toISOString().slice(0, 10),
    internshipEnd: new Date(term.internshipEnd).toISOString().slice(0, 10),
  };
}

export function mapStudentCalendarHoliday(holiday: StudentCalendarHoliday) {
  return {
    id: holiday.id,
    name: holiday.name,
    date: new Date(holiday.holidayDate).toISOString().slice(0, 10),
  };
}
