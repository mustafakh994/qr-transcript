import { useCallback, useEffect, useState } from 'react';
import { fetchCatalog, saveCatalogRequest } from '../api/catalog';
import {
  createCatalogCourse,
  createFaculty,
  ensureYearSemester,
} from '../catalogStorage';
import type { CourseCatalog } from '../types';

const emptyCatalog: CourseCatalog = { faculties: [] };

export function useCatalog() {
  const [catalog, setCatalog] = useState<CourseCatalog>(emptyCatalog);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCatalog()
      .then(setCatalog)
      .catch(() => setCatalog(emptyCatalog))
      .finally(() => setLoading(false));
  }, []);

  const persist = useCallback(async (next: CourseCatalog) => {
    setCatalog(next);
    setSaving(true);
    try {
      const saved = await saveCatalogRequest(next);
      setCatalog(saved);
    } finally {
      setSaving(false);
    }
  }, []);

  const addFaculty = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return false;

      const next: CourseCatalog = {
        faculties: [...catalog.faculties, createFaculty(trimmed)],
      };
      void persist(next);
      return true;
    },
    [catalog, persist]
  );

  const removeFaculty = useCallback(
    (facultyId: string) => {
      const next: CourseCatalog = {
        faculties: catalog.faculties.filter((f) => f.id !== facultyId),
      };
      void persist(next);
    },
    [catalog, persist]
  );

  const addCourse = useCallback(
    (facultyId: string, year: number, semester: number, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return false;

      let added = false;
      const next: CourseCatalog = {
        faculties: catalog.faculties.map((f) => {
          if (f.id !== facultyId) return f;
          const updated = ensureYearSemester(f, year, semester);
          const yearEntry = updated.years.find((y) => y.number === year)!;
          const semesterEntry = yearEntry.semesters.find(
            (s) => s.number === semester
          )!;

          if (semesterEntry.courses.some((c) => c.name === trimmed)) {
            return f;
          }

          added = true;
          return {
            ...updated,
            years: updated.years.map((y) =>
              y.number !== year
                ? y
                : {
                    ...y,
                    semesters: y.semesters.map((s) =>
                      s.number !== semester
                        ? s
                        : {
                            ...s,
                            courses: [...s.courses, createCatalogCourse(trimmed)],
                          }
                    ),
                  }
            ),
          };
        }),
      };

      if (added) void persist(next);
      return added;
    },
    [catalog, persist]
  );

  const removeCourse = useCallback(
    (facultyId: string, year: number, semester: number, courseId: string) => {
      const next: CourseCatalog = {
        faculties: catalog.faculties.map((f) =>
          f.id !== facultyId
            ? f
            : {
                ...f,
                years: f.years.map((y) =>
                  y.number !== year
                    ? y
                    : {
                        ...y,
                        semesters: y.semesters.map((s) =>
                          s.number !== semester
                            ? s
                            : {
                                ...s,
                                courses: s.courses.filter((c) => c.id !== courseId),
                              }
                        ),
                      }
                ),
              }
        ),
      };
      void persist(next);
    },
    [catalog, persist]
  );

  return {
    catalog,
    loading,
    saving,
    addFaculty,
    removeFaculty,
    addCourse,
    removeCourse,
  };
}
