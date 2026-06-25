import type {
  AcademicYear,
  CatalogCourse,
  CourseCatalog,
  Faculty,
  FlatCatalogCourse,
  Semester,
} from './types';

function createSemester(number: number): Semester {
  return { id: crypto.randomUUID(), number, courses: [] };
}

function createYear(number: number): AcademicYear {
  return {
    id: crypto.randomUUID(),
    number,
    semesters: [createSemester(1), createSemester(2)],
  };
}

export function createFaculty(name: string): Faculty {
  return { id: crypto.randomUUID(), name: name.trim(), years: [] };
}

export function createCatalogCourse(name: string): CatalogCourse {
  return { id: crypto.randomUUID(), name: name.trim() };
}

export function ensureYearSemester(
  faculty: Faculty,
  yearNumber: number,
  semesterNumber: number
): Faculty {
  let years = [...faculty.years];
  let year = years.find((y) => y.number === yearNumber);

  if (!year) {
    year = createYear(yearNumber);
    years = [...years, year].sort((a, b) => a.number - b.number);
  }

  let semesters = [...year.semesters];
  let semester = semesters.find((s) => s.number === semesterNumber);

  if (!semester) {
    semester = createSemester(semesterNumber);
    semesters = [...semesters, semester].sort((a, b) => a.number - b.number);
  }

  const updatedYear: AcademicYear = { ...year, semesters };
  return {
    ...faculty,
    years: years.map((y) => (y.id === year!.id ? updatedYear : y)),
  };
}

export function getAllCatalogCourses(catalog: CourseCatalog): FlatCatalogCourse[] {
  return catalog.faculties.flatMap((faculty) =>
    faculty.years.flatMap((year) =>
      year.semesters.flatMap((semester) =>
        semester.courses.map((course) => ({
          ...course,
          facultyId: faculty.id,
          facultyName: faculty.name,
          year: year.number,
          semester: semester.number,
        }))
      )
    )
  );
}

export function getCoursesInTerm(
  catalog: CourseCatalog,
  facultyId: string,
  year: number,
  semester: number
): FlatCatalogCourse[] {
  const faculty = catalog.faculties.find((f) => f.id === facultyId);
  if (!faculty) return [];

  const yearEntry = faculty.years.find((y) => y.number === year);
  if (!yearEntry) return [];

  const semesterEntry = yearEntry.semesters.find((s) => s.number === semester);
  if (!semesterEntry) return [];

  return semesterEntry.courses.map((course) => ({
    ...course,
    facultyId: faculty.id,
    facultyName: faculty.name,
    year,
    semester,
  }));
}

export function getTotalCourseCount(catalog: CourseCatalog): number {
  return getAllCatalogCourses(catalog).length;
}

export function getFacultyCourseCount(faculty: Faculty): number {
  return faculty.years.reduce(
    (sum, y) => sum + y.semesters.reduce((s, sem) => s + sem.courses.length, 0),
    0
  );
}
