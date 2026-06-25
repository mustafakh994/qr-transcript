import { useState } from 'react';
import {
  getFacultyCourseCount,
  getTotalCourseCount,
} from '../catalogStorage';
import {
  getSemesterLabel,
  getYearLabel,
  getYearSemesterLabel,
  SEMESTER_NUMBERS,
  YEAR_NUMBERS,
} from '../academicLabels';
import type { CourseCatalog, Faculty } from '../types';

interface Props {
  catalog: CourseCatalog;
  onAddFaculty: (name: string) => boolean;
  onRemoveFaculty: (id: string) => void;
  onAddCourse: (
    facultyId: string,
    year: number,
    semester: number,
    name: string
  ) => boolean;
  onRemoveCourse: (
    facultyId: string,
    year: number,
    semester: number,
    courseId: string
  ) => void;
}

export default function CatalogTab({
  catalog,
  onAddFaculty,
  onRemoveFaculty,
  onAddCourse,
  onRemoveCourse,
}: Props) {
  const [facultyName, setFacultyName] = useState('');
  const [expandedFaculty, setExpandedFaculty] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(1);
  const [selectedSemester, setSelectedSemester] = useState<number>(1);
  const [courseName, setCourseName] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const totalCourses = getTotalCourseCount(catalog);

  const handleAddFaculty = () => {
    if (!facultyName.trim()) {
      setLocalError('يرجى إدخال اسم الكلية');
      return;
    }
    if (catalog.faculties.some((f) => f.name.trim() === facultyName.trim())) {
      setLocalError('هذه الكلية موجودة مسبقاً');
      return;
    }
    onAddFaculty(facultyName);
    setFacultyName('');
    setLocalError(null);
  };

  const courseExistsInTerm = (
    faculty: Faculty,
    year: number,
    semester: number,
    name: string
  ) => {
    const yearEntry = faculty.years.find((y) => y.number === year);
    const semesterEntry = yearEntry?.semesters.find((s) => s.number === semester);
    return semesterEntry?.courses.some((c) => c.name === name.trim()) ?? false;
  };

  const handleAddCourse = (facultyId: string) => {
    const name = courseName.trim();
    if (!name) {
      setLocalError('يرجى إدخال اسم المقرر');
      return;
    }
    const faculty = catalog.faculties.find((f) => f.id === facultyId);
    if (
      faculty &&
      courseExistsInTerm(faculty, selectedYear, selectedSemester, name)
    ) {
      setLocalError('هذا المقرر موجود مسبقاً في هذا الفصل');
      return;
    }
    onAddCourse(facultyId, selectedYear, selectedSemester, name);
    setCourseName('');
    setLocalError(null);
  };

  const renderFacultyCourses = (faculty: Faculty) => {
    const terms = faculty.years.flatMap((year) =>
      year.semesters
        .filter((s) => s.courses.length > 0)
        .map((semester) => ({ year, semester }))
    );

    if (terms.length === 0) {
      return (
        <p className="hint faculty-empty">لا توجد مقررات مضافة بعد في هذه الكلية</p>
      );
    }

    return terms
      .sort((a, b) => {
        if (a.year.number !== b.year.number) return a.year.number - b.year.number;
        return a.semester.number - b.semester.number;
      })
      .map(({ year, semester }) => (
        <div key={`${year.number}-${semester.number}`} className="term-group">
          <h4 className="term-group-title">
            {getYearSemesterLabel(year.number, semester.number)}
          </h4>
          <ul className="catalog-courses-list">
            {semester.courses.map((course, index) => (
              <li key={course.id} className="catalog-course-item">
                <span className="course-num">{index + 1}</span>
                <span className="catalog-course-name">{course.name}</span>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() =>
                    onRemoveCourse(
                      faculty.id,
                      year.number,
                      semester.number,
                      course.id
                    )
                  }
                  title="حذف المقرر"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </div>
      ));
  };

  return (
    <div className="catalog-page">
      <div className="catalog-intro card">
        <div className="card-brand">
          <img src="/logo.png" alt="" className="card-brand-logo" aria-hidden="true" />
          <div>
            <h2>إدارة المقررات</h2>
            <p className="hint catalog-intro-text">
              أضف المقررات مرة واحدة لكل سنة وفصل دراسي. عند إنشاء باركود
              الطالب ستختار من القائمة الجاهزة.
            </p>
          </div>
        </div>
        <div className="catalog-stats">
          <span className="stat-badge">{catalog.faculties.length} كلية</span>
          <span className="stat-badge">{totalCourses} مقرر</span>
        </div>
      </div>

      {localError && <div className="alert error">{localError}</div>}

      <section className="card">
        <h3 className="section-title">إضافة كلية جديدة</h3>
        <div className="add-faculty-row">
          <input
            type="text"
            placeholder="مثال: كلية الهندسة"
            value={facultyName}
            onChange={(e) => {
              setFacultyName(e.target.value);
              setLocalError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleAddFaculty()}
          />
          <button type="button" className="btn btn-primary" onClick={handleAddFaculty}>
            + إضافة كلية
          </button>
        </div>
      </section>

      {catalog.faculties.length === 0 ? (
        <div className="card catalog-empty">
          <p>لم تُضف أي كلية بعد. ابدأ بإضافة كلية ثم أضف مقرراتها.</p>
        </div>
      ) : (
        <div className="faculties-list">
          {catalog.faculties.map((faculty) => {
            const isExpanded = expandedFaculty === faculty.id;
            return (
              <section key={faculty.id} className="card faculty-card">
                <div className="faculty-header">
                  <button
                    type="button"
                    className="faculty-toggle"
                    onClick={() =>
                      setExpandedFaculty(isExpanded ? null : faculty.id)
                    }
                  >
                    <span className="faculty-chevron">{isExpanded ? '▼' : '◀'}</span>
                    <div className="faculty-info">
                      <h3>{faculty.name}</h3>
                      <span className="faculty-count">
                        {getFacultyCourseCount(faculty)} مقرر
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="btn-icon faculty-delete"
                    onClick={() => {
                      if (
                        confirm(
                          `هل تريد حذف كلية "${faculty.name}" وجميع مقرراتها؟`
                        )
                      ) {
                        onRemoveFaculty(faculty.id);
                      }
                    }}
                    title="حذف الكلية"
                  >
                    ✕
                  </button>
                </div>

                {isExpanded && (
                  <div className="faculty-body">
                    <div className="term-selectors">
                      <div className="field">
                        <label>السنة الدراسية</label>
                        <select
                          className="select-input"
                          value={selectedYear}
                          onChange={(e) =>
                            setSelectedYear(Number(e.target.value))
                          }
                        >
                          {YEAR_NUMBERS.map((y) => (
                            <option key={y} value={y}>
                              {getYearLabel(y)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label>الفصل الدراسي</label>
                        <select
                          className="select-input"
                          value={selectedSemester}
                          onChange={(e) =>
                            setSelectedSemester(Number(e.target.value))
                          }
                        >
                          {SEMESTER_NUMBERS.map((s) => (
                            <option key={s} value={s}>
                              {getSemesterLabel(s)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <p className="term-add-hint">
                      إضافة مقررات لـ{' '}
                      <strong>
                        {getYearSemesterLabel(selectedYear, selectedSemester)}
                      </strong>
                    </p>

                    <div className="add-course-row">
                      <input
                        type="text"
                        placeholder="اسم المقرر الجديد"
                        value={courseName}
                        onChange={(e) => {
                          setCourseName(e.target.value);
                          setLocalError(null);
                        }}
                        onKeyDown={(e) =>
                          e.key === 'Enter' && handleAddCourse(faculty.id)
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleAddCourse(faculty.id)}
                      >
                        + إضافة مقرر
                      </button>
                    </div>

                    <div className="faculty-courses-overview">
                      {renderFacultyCourses(faculty)}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
