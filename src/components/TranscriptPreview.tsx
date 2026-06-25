import { groupCoursesByYearSemester, getYearSemesterLabel } from '../academicLabels';
import type { TranscriptPayload } from '../types';

interface Props {
  data: TranscriptPayload;
  compact?: boolean;
  official?: boolean;
}

export default function TranscriptPreview({
  data,
  compact = false,
  official = false,
}: Props) {
  const hasTerms = data.courses.some(
    (c) => c.year !== undefined && c.semester !== undefined
  );
  const groups = hasTerms
    ? groupCoursesByYearSemester(data.courses)
    : [{ key: 'all', year: 0, semester: 0, courses: data.courses }];

  return (
    <div
      className={`transcript-preview ${compact ? 'compact' : ''} ${official ? 'official' : ''}`}
    >
      {!compact && <h3>محتوى الكشف</h3>}
      {official && <h3 className="courses-section-title">المقررات والتقديرات</h3>}
      <dl>
        <div className="preview-row">
          <dt>الاسم الثلاثي</dt>
          <dd>{data.studentName}</dd>
        </div>
        <div className="preview-row">
          <dt>اسم الأم</dt>
          <dd>{data.motherName}</dd>
        </div>
        <div className="preview-row">
          <dt>المعدل التراكمي</dt>
          <dd>{data.cumulativeGPA.toFixed(2)}</dd>
        </div>
        <div className="preview-row">
          <dt>المعدل النهائي</dt>
          <dd>{data.finalGPA.toFixed(2)}</dd>
        </div>
      </dl>

      {data.courses.length > 0 && (
        <div className="courses-by-term">
          {groups.map((group) => (
            <div key={group.key ?? `${group.year}-${group.semester}`} className="term-courses-block">
              {hasTerms && group.year > 0 && (
                <h4 className="term-table-title">
                  {getYearSemesterLabel(group.year, group.semester)}
                </h4>
              )}
              <table className="courses-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>المقرر</th>
                    <th>التقدير</th>
                  </tr>
                </thead>
                <tbody>
                  {group.courses.map((course, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{course.name}</td>
                      <td>{course.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
