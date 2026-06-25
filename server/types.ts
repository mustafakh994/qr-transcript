export interface CatalogCourse {
  id: string;
  name: string;
}

export interface Semester {
  id: string;
  number: number;
  courses: CatalogCourse[];
}

export interface AcademicYear {
  id: string;
  number: number;
  semesters: Semester[];
}

export interface Faculty {
  id: string;
  name: string;
  years: AcademicYear[];
}

export interface CourseCatalog {
  faculties: Faculty[];
}
