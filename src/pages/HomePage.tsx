import { useCallback, useRef, useState } from 'react';
import QRCode from 'qrcode';
import CatalogTab from '../components/CatalogTab';
import CourseSelector from '../components/CourseSelector';
import TranscriptPreview from '../components/TranscriptPreview';
import PoweredByFooter from '../components/PoweredByFooter';
import UsersTab from '../components/UsersTab';
import UniversityLogo from '../components/UniversityLogo';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../hooks/useCatalog';
import { useUsers } from '../hooks/useUsers';
import type { FlatCatalogCourse, TranscriptData, TranscriptPayload } from '../types';
import {
  buildViewUrl,
  decodeFromQr,
  getPayloadFromForm,
  validateForm,
} from '../utils';

type Tab = 'catalog' | 'create' | 'scan' | 'users';

const initialData: TranscriptData = {
  studentName: '',
  motherName: '',
  cumulativeGPA: '',
  finalGPA: '',
  selectedCourses: [],
};

export default function HomePage() {
  const { logout, session } = useAuth();
  const {
    catalog,
    addFaculty,
    removeFaculty,
    addCourse,
    removeCourse,
  } = useCatalog();
  const { users, addUser, removeUser, updatePassword } = useUsers();

  const [formData, setFormData] = useState<TranscriptData>(initialData);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [viewUrl, setViewUrl] = useState<string | null>(null);
  const [preview, setPreview] = useState<TranscriptPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('create');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const updateField = <K extends keyof TranscriptData>(
    key: K,
    value: TranscriptData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const toggleCourse = (course: FlatCatalogCourse, checked: boolean) => {
    setFormData((prev) => {
      if (checked) {
        if (prev.selectedCourses.some((c) => c.catalogId === course.id)) {
          return prev;
        }
        return {
          ...prev,
          selectedCourses: [
            ...prev.selectedCourses,
            {
              catalogId: course.id,
              name: course.name,
              grade: '',
              year: course.year,
              semester: course.semester,
              facultyName: course.facultyName,
            },
          ],
        };
      }
      return {
        ...prev,
        selectedCourses: prev.selectedCourses.filter(
          (c) => c.catalogId !== course.id
        ),
      };
    });
    setError(null);
  };

  const updateGrade = (catalogId: string, grade: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedCourses: prev.selectedCourses.map((c) =>
        c.catalogId === catalogId ? { ...c, grade } : c
      ),
    }));
    setError(null);
  };

  const selectAllInTerm = (courses: FlatCatalogCourse[]) => {
    setFormData((prev) => {
      const existing = new Map(
        prev.selectedCourses.map((c) => [c.catalogId, c])
      );
      courses.forEach((course) => {
        if (!existing.has(course.id)) {
          existing.set(course.id, {
            catalogId: course.id,
            name: course.name,
            grade: '',
            year: course.year,
            semester: course.semester,
            facultyName: course.facultyName,
          });
        }
      });
      return { ...prev, selectedCourses: Array.from(existing.values()) };
    });
    setError(null);
  };

  const deselectAllInTerm = (courses: FlatCatalogCourse[]) => {
    const ids = new Set(courses.map((c) => c.id));
    setFormData((prev) => ({
      ...prev,
      selectedCourses: prev.selectedCourses.filter(
        (c) => !ids.has(c.catalogId)
      ),
    }));
    setError(null);
  };

  const generateQr = useCallback(async () => {
    const validationError = validateForm(formData);
    if (validationError) {
      setError(validationError);
      return;
    }

    const url = buildViewUrl(formData);
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 400,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#0c1f3d', light: '#ffffff' },
      });
      setQrDataUrl(dataUrl);
      setViewUrl(url);
      setPreview(getPayloadFromForm(formData));
      setError(null);
    } catch {
      setError('حدث خطأ أثناء توليد رمز QR');
    }
  }, [formData]);

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.download = `qr-${formData.studentName.replace(/\s+/g, '-') || 'transcript'}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  const resetForm = () => {
    setFormData(initialData);
    setQrDataUrl(null);
    setViewUrl(null);
    setPreview(null);
    setError(null);
  };

  const handleFileScan = async (file: File) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;

    img.onload = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      try {
        const { default: jsQR } = await import('jsqr');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (!code) {
          setError('لم يتم العثور على رمز QR في الصورة');
          return;
        }

        if (code.data.startsWith('http://') || code.data.startsWith('https://')) {
          window.location.href = code.data;
          return;
        }

        const decoded = decodeFromQr(code.data);
        if (!decoded) {
          setError('محتوى الرمز غير متوافق مع كشف العلامات');
          return;
        }

        setPreview(decoded);
        setError(null);
      } catch {
        setError('فشل قراءة رمز QR');
      } finally {
        URL.revokeObjectURL(url);
      }
    };
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-content header-content-row">
          <UniversityLogo subtitle="نظام الساعات — مولّد QR لكشف العلامات" />
          <div className="header-user-area">
            {session && (
              <span className="header-username">مرحباً، {session.username}</span>
            )}
            <button type="button" className="btn btn-outline logout-btn" onClick={logout}>
              تسجيل الخروج
            </button>
          </div>
        </div>
        <div className="header-accent" />
      </header>

      <main className="main">
        <div className="tabs">
          <button
            className={`tab ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            إدارة المقررات
          </button>
          <button
            className={`tab ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            إنشاء كود QR
          </button>
          <button
            className={`tab ${activeTab === 'scan' ? 'active' : ''}`}
            onClick={() => setActiveTab('scan')}
          >
            قراءة كود QR
          </button>
          <button
            className={`tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            المستخدمون
          </button>
        </div>

        {error && activeTab !== 'catalog' && activeTab !== 'users' && (
          <div className="alert error">{error}</div>
        )}

        {activeTab === 'catalog' && (
          <CatalogTab
            catalog={catalog}
            onAddFaculty={addFaculty}
            onRemoveFaculty={removeFaculty}
            onAddCourse={addCourse}
            onRemoveCourse={removeCourse}
          />
        )}

        {activeTab === 'create' && (
          <div className="grid create-grid">
            <section className="card form-card">
              <div className="card-brand">
                <img src="/logo.png" alt="" className="card-brand-logo" aria-hidden="true" />
                <h2>بيانات الطالب</h2>
              </div>

              <div className="field">
                <label htmlFor="studentName">الاسم الثلاثي</label>
                <input
                  id="studentName"
                  type="text"
                  placeholder="مثال: أحمد محمد علي"
                  value={formData.studentName}
                  onChange={(e) => updateField('studentName', e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="motherName">اسم الأم</label>
                <input
                  id="motherName"
                  type="text"
                  placeholder="مثال: فاطمة حسن"
                  value={formData.motherName}
                  onChange={(e) => updateField('motherName', e.target.value)}
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="cumulativeGPA">المعدل التراكمي</label>
                  <input
                    id="cumulativeGPA"
                    type="text"
                    inputMode="decimal"
                    placeholder="مثال: 3.75"
                    value={formData.cumulativeGPA}
                    onChange={(e) =>
                      updateField('cumulativeGPA', e.target.value)
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="finalGPA">المعدل النهائي</label>
                  <input
                    id="finalGPA"
                    type="text"
                    inputMode="decimal"
                    placeholder="مثال: 3.50"
                    value={formData.finalGPA}
                    onChange={(e) => updateField('finalGPA', e.target.value)}
                  />
                </div>
              </div>

              <div className="courses-section">
                <CourseSelector
                  catalog={catalog}
                  selectedCourses={formData.selectedCourses}
                  onToggleCourse={toggleCourse}
                  onUpdateGrade={updateGrade}
                  onSelectAllInTerm={selectAllInTerm}
                  onDeselectAllInTerm={deselectAllInTerm}
                />
              </div>

              <div className="actions">
                <button type="button" className="btn btn-primary" onClick={generateQr}>
                  توليد رمز QR
                </button>
                <button type="button" className="btn btn-outline" onClick={resetForm}>
                  مسح النموذج
                </button>
              </div>
            </section>

            <section className="card preview-card">
              <div className="card-brand">
                <img src="/logo.png" alt="" className="card-brand-logo" aria-hidden="true" />
                <h2>معاينة QR</h2>
              </div>

              {qrDataUrl ? (
                <div className="qr-result">
                  <div className="qr-image-wrap">
                    <img src={qrDataUrl} alt="رمز QR لكشف العلامات" />
                  </div>
                  <p className="hint">
                    عند مسح هذا الرمز بالهاتف، ستُفتح صفحة تعرض جميع بيانات
                    الطالب تلقائياً.
                  </p>
                  {viewUrl && (
                    <div className="view-url-box">
                      <span className="view-url-label">رابط الصفحة:</span>
                      <a href={viewUrl} target="_blank" rel="noopener noreferrer" className="view-url-link">
                        {viewUrl}
                      </a>
                    </div>
                  )}
                  <button type="button" className="btn btn-primary" onClick={downloadQr}>
                    تحميل الصورة PNG
                  </button>
                </div>
              ) : (
                <div className="qr-placeholder">
                  <div className="placeholder-icon">⬛</div>
                  <p>املأ البيانات واختر المقررات ثم اضغط «توليد رمز QR»</p>
                </div>
              )}

              {preview && <TranscriptPreview data={preview} />}
            </section>
          </div>
        )}

        {activeTab === 'scan' && (
          <div className="grid scan-grid">
            <section className="card">
              <h2>قراءة رمز QR</h2>
              <p className="hint">
                ارفع صورة تحتوي على رمز QR من كشف العلامات — سيتم فتح صفحة
                عرض البيانات تلقائياً.
              </p>
              <label className="upload-area">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileScan(file);
                  }}
                />
                <span className="upload-icon">📷</span>
                <span>اضغط لرفع صورة QR</span>
              </label>
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </section>

            <section className="card">
              <h2>البيانات المقروءة</h2>
              {preview ? (
                <TranscriptPreview data={preview} />
              ) : (
                <div className="qr-placeholder">
                  <p>لم تُقرأ أي بيانات بعد</p>
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'users' && session && (
          <UsersTab
            users={users}
            currentUserId={session.userId}
            onAddUser={addUser}
            onRemoveUser={removeUser}
            onChangePassword={updatePassword}
          />
        )}
      </main>

      <footer className="footer">
        <img src="/logo.png" alt="" className="footer-logo" aria-hidden="true" />
        <p>جامعة ماري الخاصة — Mari Private University</p>
        <span className="footer-sub">نظام الساعات · مولّد QR لكشف العلامات</span>
      </footer>

      <PoweredByFooter />
    </div>
  );
}
