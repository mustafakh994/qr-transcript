export const YEAR_NUMBERS = [1, 2, 3, 4, 5, 6] as const;
export const SEMESTER_NUMBERS = [1, 2] as const;

const YEAR_LABELS: Record<number, string> = {
  1: 'الأولى',
  2: 'الثانية',
  3: 'الثالثة',
  4: 'الرابعة',
  5: 'الخامسة',
  6: 'السادسة',
};

export function getYearLabel(year: number): string {
  return `السنة ${YEAR_LABELS[year] ?? year}`;
}

export function getSemesterLabel(semester: number): string {
  return semester === 1 ? 'الفصل الأول' : semester === 2 ? 'الفصل الثاني' : `الفصل ${semester}`;
}

export function getYearSemesterLabel(year: number, semester: number): string {
  return `${getYearLabel(year)} — ${getSemesterLabel(semester)}`;
}

export function sortByYearSemester<T extends { year: number; semester: number }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.semester - b.semester;
  });
}

export function groupCoursesByYearSemester<T extends { year?: number; semester?: number }>(
  courses: T[]
): { key: string; year: number; semester: number; courses: T[] }[] {
  const groups = new Map<string, { year: number; semester: number; courses: T[] }>();

  for (const course of courses) {
    const year = course.year ?? 0;
    const semester = course.semester ?? 0;
    const key = `${year}-${semester}`;
    if (!groups.has(key)) {
      groups.set(key, { year, semester, courses: [] });
    }
    groups.get(key)!.courses.push(course);
  }

  return Array.from(groups.entries())
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.semester - b.semester;
    });
}
