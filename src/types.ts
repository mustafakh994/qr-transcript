export interface AppUser {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  username: string;
}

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

export interface SelectedCourse {
  catalogId: string;
  name: string;
  grade: string;
  year: number;
  semester: number;
  facultyName: string;
}

export interface TranscriptCourse {
  name: string;
  grade: string;
  year?: number;
  semester?: number;
}

export interface TranscriptData {
  studentName: string;
  motherName: string;
  cumulativeGPA: string;
  finalGPA: string;
  selectedCourses: SelectedCourse[];
}

export interface TranscriptPayload {
  type: 'transcript';
  version: 1;
  studentName: string;
  motherName: string;
  cumulativeGPA: number;
  finalGPA: number;
  courses: TranscriptCourse[];
  generatedAt: string;
}

export interface FlatCatalogCourse extends CatalogCourse {
  facultyId: string;
  facultyName: string;
  year: number;
  semester: number;
}
