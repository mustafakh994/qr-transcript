import { useState } from 'react';
import { getCoursesInTerm } from '../catalogStorage';
import {
  getSemesterLabel,
  getYearLabel,
  getYearSemesterLabel,
  SEMESTER_NUMBERS,
  YEAR_NUMBERS,
} from '../academicLabels';
import type { CourseCatalog, FlatCatalogCourse, SelectedCourse } from '../types';

interface Props {
  catalog: CourseCatalog;
  selectedCourses: SelectedCourse[];
  onToggleCourse: (course: FlatCatalogCourse, checked: boolean) => void;
  onUpdateGrade: (catalogId: string, grade: string) => void;
  onSelectAllInTerm: (courses: FlatCatalogCourse[]) => void;
  onDeselectAllInTerm: (courses: FlatCatalogCourse[]) => void;
}

export default function CourseSelector({
  catalog,
  selectedCourses,
  onToggleCourse,
  onUpdateGrade,
  onSelectAllInTerm,
  onDeselectAllInTerm,
}: Props) {
  const [filterFaculty, setFilterFaculty] = useState<string>(
    catalog.faculties[0]?.id ?? ''
  );
  const [selectedYear, setSelectedYear] = useState<number>(1);
  const [selectedSemester, setSelectedSemester] = useState<number>(1);

  const selectedIds = new Set(selectedCourses.map((c) => c.catalogId));

  const getGrade = (catalogId: string) =>
    selectedCourses.find((c) => c.catalogId === catalogId)?.grade ?? '';

  if (catalog.faculties.length === 0) {
    return (
      <div className="course-selector-empty">
        <p>لا توجد مقررات مضافة بعد.</p>
        <p className="hint">
          انتقل إلى تبويب «إدارة المقررات» لإضافة الكليات والمقررات أولاً.
        </p>
      </div>
    );
  }

  const termCourses = filterFaculty
    ? getCoursesInTerm(catalog, filterFaculty, selectedYear, selectedSemester)
    : [];

  const allSelected =
    termCourses.length > 0 &&
    termCourses.every((c) => selectedIds.has(c.id));

  return (
    <div className="course-selector">
      <div className="courses-header">
        <h3>اختيار المقررات</h3>
        <span className="selected-count">
          {selectedCourses.length} مقرر مختار
        </span>
      </div>

      <div className="term-selectors">
        <div className="field">
          <label htmlFor="facultyFilter">الكلية</label>
          <select
            id="facultyFilter"
            className="select-input"
            value={filterFaculty}
            onChange={(e) => setFilterFaculty(e.target.value)}
          >
            {catalog.faculties.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="yearFilter">السنة الدراسية</label>
          <select
            id="yearFilter"
            className="select-input"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
          >
            {YEAR_NUMBERS.map((y) => (
              <option key={y} value={y}>
                {getYearLabel(y)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="semesterFilter">الفصل الدراسي</label>
          <select
            id="semesterFilter"
            className="select-input"
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(Number(e.target.value))}
          >
            {SEMESTER_NUMBERS.map((s) => (
              <option key={s} value={s}>
                {getSemesterLabel(s)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="term-group-selector">
        <div className="faculty-group-header">
          <span className="faculty-group-name">
            {getYearSemesterLabel(selectedYear, selectedSemester)}
          </span>
          {termCourses.length > 0 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                allSelected
                  ? onDeselectAllInTerm(termCourses)
                  : onSelectAllInTerm(termCourses)
              }
            >
              {allSelected ? 'إلغاء الكل' : 'تحديد الكل'}
            </button>
          )}
        </div>

        {termCourses.length === 0 ? (
          <div className="course-selector-empty term-empty">
            <p>لا توجد مقررات في هذا الفصل.</p>
            <p className="hint">أضف مقررات من تبويب «إدارة المقررات».</p>
          </div>
        ) : (
          <div className="selectable-courses">
            {termCourses.map((course) => {
              const isSelected = selectedIds.has(course.id);
              return (
                <div
                  key={course.id}
                  className={`selectable-course ${isSelected ? 'selected' : ''}`}
                >
                  <label className="course-checkbox-label">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) =>
                        onToggleCourse(course, e.target.checked)
                      }
                    />
                    <span className="course-checkbox-name">{course.name}</span>
                  </label>
                  {isSelected && (
                    <input
                      type="text"
                      className="grade-input-inline"
                      placeholder="التقدير"
                      value={getGrade(course.id)}
                      onChange={(e) => onUpdateGrade(course.id, e.target.value)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedCourses.length > 0 && (
        <div className="selected-summary">
          <h4>المقررات المختارة</h4>
          <SelectedCoursesSummary selectedCourses={selectedCourses} />
        </div>
      )}
    </div>
  );
}

function SelectedCoursesSummary({
  selectedCourses,
}: {
  selectedCourses: SelectedCourse[];
}) {
  const grouped = new Map<string, SelectedCourse[]>();
  for (const course of selectedCourses) {
    const key = `${course.year}-${course.semester}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(course);
  }

  const sortedKeys = Array.from(grouped.keys()).sort((a, b) => {
    const [ay, as] = a.split('-').map(Number);
    const [by, bs] = b.split('-').map(Number);
    if (ay !== by) return ay - by;
    return as - bs;
  });

  return (
    <div className="selected-summary-groups">
      {sortedKeys.map((key) => {
        const [year, semester] = key.split('-').map(Number);
        const courses = grouped.get(key)!;
        return (
          <div key={key} className="selected-summary-term">
            <span className="selected-summary-label">
              {getYearSemesterLabel(year, semester)}
            </span>
            <span className="selected-summary-count">{courses.length} مقرر</span>
          </div>
        );
      })}
    </div>
  );
}
