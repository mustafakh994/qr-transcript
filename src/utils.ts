import type { TranscriptData, TranscriptPayload } from './types';

export function buildPayload(data: TranscriptData): TranscriptPayload {
  return {
    type: 'transcript',
    version: 1,
    studentName: data.studentName.trim(),
    motherName: data.motherName.trim(),
    cumulativeGPA: parseFloat(data.cumulativeGPA) || 0,
    finalGPA: parseFloat(data.finalGPA) || 0,
    courses: data.selectedCourses
      .filter((c) => c.grade.trim())
      .map((c) => ({
        name: c.name.trim(),
        grade: c.grade.trim(),
        year: c.year,
        semester: c.semester,
      })),
    generatedAt: new Date().toISOString(),
  };
}

export function validateForm(data: TranscriptData): string | null {
  if (!data.studentName.trim()) return 'يرجى إدخال الاسم الثلاثي';
  if (!data.motherName.trim()) return 'يرجى إدخال اسم الأم';
  if (!data.cumulativeGPA.trim()) return 'يرجى إدخال المعدل التراكمي';
  if (!data.finalGPA.trim()) return 'يرجى إدخال المعدل النهائي';

  const gpaPattern = /^\d+(\.\d{1,2})?$/;
  if (!gpaPattern.test(data.cumulativeGPA)) return 'المعدل التراكمي غير صالح';
  if (!gpaPattern.test(data.finalGPA)) return 'المعدل النهائي غير صالح';

  if (data.selectedCourses.length === 0) {
    return 'يرجى اختيار مقرر واحد على الأقل';
  }

  const missingGrade = data.selectedCourses.some((c) => !c.grade.trim());
  if (missingGrade) return 'يرجى إدخال التقدير لكل مقرر مختار';

  return null;
}

function payloadToBase64(payload: TranscriptPayload): string {
  const json = JSON.stringify(payload);
  const base64 = btoa(unescape(encodeURIComponent(json)));
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64ToPayload(base64url: string): TranscriptPayload | null {
  try {
    let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    const json = decodeURIComponent(escape(atob(base64)));
    return parsePayload(json);
  } catch {
    return null;
  }
}

function parsePayload(json: string): TranscriptPayload | null {
  try {
    const parsed = JSON.parse(json);
    if (parsed?.type === 'transcript' && parsed?.version === 1) {
      return parsed as TranscriptPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildViewUrl(data: TranscriptData, origin?: string): string {
  const payload = buildPayload(data);
  const encoded = payloadToBase64(payload);
  const base = origin ?? window.location.origin;
  return `${base}/view?d=${encoded}`;
}

export function decodePayloadFromParam(param: string | null): TranscriptPayload | null {
  if (!param) return null;
  return base64ToPayload(param);
}

export function decodeFromQr(text: string): TranscriptPayload | null {
  const trimmed = text.trim();

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      const d = url.searchParams.get('d');
      if (d) return base64ToPayload(d);
    } catch {
      return null;
    }
  }

  const fromJson = parsePayload(trimmed);
  if (fromJson) return fromJson;

  return base64ToPayload(trimmed);
}

export function getPayloadFromForm(data: TranscriptData): TranscriptPayload {
  return buildPayload(data);
}
