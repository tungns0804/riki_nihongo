import { N5_LEGACY_COURSE_ID, n5LegacyTarget } from '../course/n5-legacy';
import { readJson, writeJson } from './local-storage';

/**
 * Chuyển tiến độ của học phần chung `n5-bai-hoc` sang các học phần theo bài (`n5-bai-4`,
 * `n5-so-dem`…) — xem core/course/n5-legacy.ts.
 *
 * Chạy MỘT lần, SAU migrateRikiN4Progress (bước đó còn chép tiến độ riki_n4 vào
 * `n5-bai-hoc`), trước khi store nào đọc localStorage. Như bước kia: không xoá khoá cũ,
 * và gộp chứ không ghi đè — bài nào đã có tiến độ ở chỗ mới thì giữ bản luyện nhiều hơn.
 *
 * Chuyển: tiến độ từng bài, ghi chú từng câu, cụm từ vựng đang chọn, và các bài mở gần
 * đây (để khối "Học tiếp" ở trang gốc không dẫn vào địa chỉ cũ).
 */
const MIGRATED_KEY = 'riki:migrated:n5-split';

type Stat = { attempts?: number; moduleId?: string } & Record<string, unknown>;

export function migrateN5Split(): void {
  if (readJson<boolean>(MIGRATED_KEY, false) === true) return;

  // Tiến độ: khoá theo id bài, phần học nằm trong `moduleId` của từng mục.
  const progress = readJson<Record<string, Stat> | null>(`riki:progress:${N5_LEGACY_COURSE_ID}`, null);
  if (progress && typeof progress === 'object') {
    const targets = new Map<string, Record<string, Stat>>();
    for (const [unitId, stat] of Object.entries(progress)) {
      const target = n5LegacyTarget(stat?.moduleId ?? '', unitId);
      if (!target) continue;
      const key = `riki:progress:${target.courseId}`;
      if (!targets.has(key)) targets.set(key, readJson<Record<string, Stat>>(key, {}));
      const map = targets.get(key)!;
      const existing = map[target.unitId];
      if (!existing || (stat?.attempts ?? 0) > (existing.attempts ?? 0)) map[target.unitId] = stat;
    }
    for (const [key, map] of targets) writeJson(key, map);
  }

  // Ghi chú: khoá `<phần học>/<bài>/<câu>`.
  const notes = readJson<Record<string, string> | null>(`riki:notes:${N5_LEGACY_COURSE_ID}`, null);
  if (notes && typeof notes === 'object') {
    const targets = new Map<string, Record<string, string>>();
    for (const [noteKey, text] of Object.entries(notes)) {
      const [moduleId, unitId, ...rest] = noteKey.split('/');
      const target = n5LegacyTarget(moduleId, unitId ?? '');
      if (!target || typeof text !== 'string') continue;
      const key = `riki:notes:${target.courseId}`;
      if (!targets.has(key)) targets.set(key, readJson<Record<string, string>>(key, {}));
      const map = targets.get(key)!;
      const newKey = [moduleId, target.unitId, ...rest].join('/');
      if (!map[newKey]) map[newKey] = text;
    }
    for (const [key, map] of targets) writeJson(key, map);
  }

  // Cụm từ vựng đang chọn: `riki:vocab-group:<học phần>/<phần học>/<bài>`.
  const prefix = `riki:vocab-group:${N5_LEGACY_COURSE_ID}/`;
  for (const key of storageKeys()) {
    if (!key.startsWith(prefix)) continue;
    const [moduleId, unitId] = key.slice(prefix.length).split('/');
    const target = n5LegacyTarget(moduleId, unitId ?? '');
    if (!target) continue;
    const newKey = `riki:vocab-group:${target.courseId}/${moduleId}/${target.unitId}`;
    if (readJson<unknown>(newKey, null) === null) writeJson(newKey, readJson<unknown>(key, null));
  }

  // Bài mở gần đây.
  const recent = readJson<unknown>('riki:recent', null);
  if (Array.isArray(recent)) {
    const next = recent.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const item = entry as Record<string, unknown>;
      if (item['courseId'] !== N5_LEGACY_COURSE_ID) return entry;
      const target = n5LegacyTarget(String(item['moduleId']), String(item['unitId']));
      if (!target) return entry;
      const path = String(item['path'] ?? '')
        .replace(`/${N5_LEGACY_COURSE_ID}/`, `/${target.courseId}/`)
        .replace(new RegExp(`/${escapeRegExp(String(item['unitId']))}$`), `/${target.unitId}`);
      return { ...item, courseId: target.courseId, unitId: target.unitId, path };
    });
    writeJson('riki:recent', next);
  }

  writeJson(MIGRATED_KEY, true);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function storageKeys(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? '');
  } catch {
    return [];
  }
}
