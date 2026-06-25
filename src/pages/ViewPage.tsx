import { Link, useSearchParams } from 'react-router-dom';
import PoweredByFooter from '../components/PoweredByFooter';
import TranscriptPreview from '../components/TranscriptPreview';
import { decodePayloadFromParam } from '../utils';

export default function ViewPage() {
  const [searchParams] = useSearchParams();
  const data = decodePayloadFromParam(searchParams.get('d'));

  if (!data) {
    return (
      <div className="app view-page">
        <main className="main view-main">
          <div className="card view-card error-card">
            <div className="error-icon">⚠️</div>
            <h1>كشف غير صالح</h1>
            <p className="hint">
              لم يتم العثور على بيانات صحيحة. تأكد من مسح رمز QR صادر من نظام
              كشف العلامات.
            </p>
            <Link to="/" className="btn btn-primary">
              العودة للصفحة الرئيسية
            </Link>
          </div>
        </main>
        <PoweredByFooter />
      </div>
    );
  }

  const date = new Date(data.generatedAt).toLocaleDateString('ar-IQ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="app view-page">
      <main className="main view-main">
        <div className="official-document">
          <div className="document-watermark">
            <img src="/logo.png" alt="" aria-hidden="true" />
          </div>

          <div className="document-header document-header-compact">
            <img
              src="/logo.png"
              alt="جامعة ماري الخاصة"
              className="document-logo"
            />
            <div className="document-title-block">
              <h1>كشف علامات الطالب</h1>
              <span className="document-meta">
                جامعة ماري الخاصة · نظام الساعات · {date}
              </span>
            </div>
          </div>

          <div className="document-divider" />

          <div className="student-banner student-banner-compact">
            <div className="student-info">
              <h2>{data.studentName}</h2>
              <p>اسم الأم: {data.motherName}</p>
            </div>
            <div className="gpa-inline">
              <div className="gpa-inline-item">
                <span className="gpa-label">المعدل التراكمي</span>
                <span className="gpa-value">{data.cumulativeGPA.toFixed(2)}</span>
              </div>
              <div className="gpa-inline-item accent">
                <span className="gpa-label">المعدل النهائي</span>
                <span className="gpa-value">{data.finalGPA.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <TranscriptPreview data={data} compact official />

          <div className="document-footer document-footer-compact">
            <p className="view-footer-note">
              تم التحقق من صحة هذه البيانات عبر رمز QR
            </p>
            <p className="document-university">Mari Private University</p>
          </div>
        </div>
      </main>

      <PoweredByFooter />
    </div>
  );
}
