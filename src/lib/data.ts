import type { MediaAsset, ProgressEvent, StepSummary, Student } from './database.types';
import { DEFAULT_ASSETS } from '../data/defaultAssets';
import { photoKey } from '../data/exercisesCatalog';
import { errorText, supabase } from './supabase';

function unwrap<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(errorText(r.error));
  return r.data as T;
}

export const listStudents = async (): Promise<Student[]> => unwrap(await supabase.from('students').select('*').order('created_at'));
export const getStudent = async (id: string): Promise<Student | null> => unwrap(await supabase.from('students').select('*').eq('id', id).maybeSingle());
export const getSummary = async (id: string): Promise<StepSummary[]> => unwrap(await supabase.from('student_step_summary').select('*').eq('student_id', id));

export async function saveAttempt(e: Pick<ProgressEvent, 'student_id' | 'module_key' | 'step_key' | 'attempts' | 'completed' | 'last_score' | 'metadata'>) {
  const { error } = await supabase.from('progress_events').insert(e);
  if (error) throw new Error(errorText(error));
}

export type Photo = MediaAsset & { url: string };
/** Fotos visibles para el alumno (las propias pisan a las globales), con URL firmada si están en Storage. */
export async function getPhotos(studentId: string): Promise<Map<string, Photo>> {
  const rows = unwrap(await supabase.from('media_assets').select('*').or(`student_id.is.null,student_id.eq.${studentId}`));
  rows.sort((a, b) => Number(a.student_id !== null) - Number(b.student_id !== null));
  const withImage = rows.filter((r): r is MediaAsset & { image_url: string } => !!r.image_url);
  const paths = withImage.map((r) => r.image_url).filter((u) => !/^(https?:)?\//.test(u));
  const signed = new Map<string, string>();
  if (paths.length) {
    const data = unwrap(await supabase.storage.from('media').createSignedUrls(paths, 60 * 60 * 4));
    data.forEach((d) => { if (d.path && d.signedUrl) signed.set(d.path, d.signedUrl); });
  }
  const out = new Map<string, Photo>();
  for (const r of withImage) {
    const url = signed.get(r.image_url) ?? (/^(https?:)?\//.test(r.image_url) ? r.image_url : null);
    if (url) out.set(r.category === 'portrait' ? 'portrait' : photoKey({ category: r.category, label: r.label }), { ...r, url });
  }
  for (const a of DEFAULT_ASSETS) {
    const key = photoKey({ category: a.category, label: a.label });
    if (!out.has(key)) {
      out.set(key, {
        id: `default-${key}`,
        student_id: null,
        category: a.category,
        label: a.label,
        image_url: a.url,
        audio_url: null,
        age_band: null,
        is_real_photo: false,
        url: a.url,
      });
    }
  }
  return out;
}

export async function uploadPhoto(studentId: string, category: MediaAsset['category'], label: string, file: File) {
  if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) throw new Error('Elegí una imagen de hasta 5 MB.');
  const path = `${studentId}/${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase() || 'jpg'}`;
  unwrap(await supabase.storage.from('media').upload(path, file));
  const old = unwrap(await supabase.from('media_assets').select('*').eq('student_id', studentId).eq('category', category).eq('label', label));
  const { error } = await supabase.from('media_assets').insert({ student_id: studentId, category, label, image_url: path, is_real_photo: true });
  if (error) throw new Error(errorText(error));
  await Promise.all(old.map(removePhoto));
}
export async function removePhoto(a: MediaAsset) {
  const { error } = await supabase.from('media_assets').delete().eq('id', a.id);
  if (error) throw new Error(errorText(error));
  if (a.image_url?.startsWith(`${a.student_id}/`)) await supabase.storage.from('media').remove([a.image_url]);
}
