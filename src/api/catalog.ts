import { apiFetch } from './client';
import type { CourseCatalog } from '../types';

export async function fetchCatalog(): Promise<CourseCatalog> {
  return apiFetch<CourseCatalog>('/api/catalog');
}

export async function saveCatalogRequest(
  catalog: CourseCatalog
): Promise<CourseCatalog> {
  return apiFetch<CourseCatalog>('/api/catalog', {
    method: 'PUT',
    body: JSON.stringify(catalog),
  });
}
