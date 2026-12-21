import type { ModuleId } from '../models/content.model';

/**
 * Học phần cũ chứa mọi bài N5, trước khi tách mỗi bài học N5 thành một học phần riêng
 * (như N4). Địa chỉ cũ (`/n5-bai-hoc/grammar/04-bai-4-phan-1`) và tiến độ đã lưu dưới
 * mã này được chuyển sang chỗ mới theo bảng dưới.
 */
export const N5_LEGACY_COURSE_ID = 'n5-bai-hoc';

export interface N5LegacyTarget {
  courseId: string;
  unitId: string;
}

/**
 * `<phần học>/<id bài cũ>` → học phần và id bài mới.
 *
 * Id bài mới khác nhau giữa các phần học của cùng học phần (`01-tu-vung-phan-1`,
 * `01-ngu-phap-phan-1`): tiến độ tra theo id bài, mà hồi còn chung học phần thì
 * `vocabulary/01-so-dem` và `grammar/01-so-dem` đè lên nhau.
 */
export const N5_LEGACY_UNITS: Readonly<Record<string, N5LegacyTarget>> = {
  'vocabulary/01-so-dem': { courseId: 'n5-so-dem', unitId: '01-bang-so-dem' },
  'grammar/01-so-dem': { courseId: 'n5-so-dem', unitId: '01-so-dem' },
  'grammar/01-so-dem-luyen-tap': { courseId: 'n5-so-dem', unitId: '01-so-dem-luyen-tap' },
  'vocabulary/04-bai-4-phan-1': { courseId: 'n5-bai-4', unitId: '01-tu-vung-phan-1' },
  'kanji/04-buoi-4': { courseId: 'n5-bai-4', unitId: '01-kanji' },
  'grammar/04-bai-4-phan-1': { courseId: 'n5-bai-4', unitId: '01-ngu-phap-phan-1' },
  'grammar/04-bai-4-phan-1-luyen-tap': { courseId: 'n5-bai-4', unitId: '01-ngu-phap-phan-1-luyen-tap' },
  'kanji/11-buoi-11': { courseId: 'n5-bai-11', unitId: '01-kanji' },
  'kanji/12-buoi-12': { courseId: 'n5-bai-12', unitId: '01-kanji' },
  'kanji/13-buoi-13': { courseId: 'n5-bai-13', unitId: '01-kanji' },
  'kanji/13-buoi-13-trac-nghiem': { courseId: 'n5-bai-13', unitId: '01-kanji-trac-nghiem' },
  'kanji/14-buoi-14': { courseId: 'n5-bai-14', unitId: '01-kanji' },
  'kanji/25-buoi-25': { courseId: 'n5-bai-25', unitId: '01-kanji' },
  'vocabulary/25-bai-25-phan-1': { courseId: 'n5-bai-25', unitId: '01-tu-vung-phan-1' },
  'grammar/25-bai-25-phan-1': { courseId: 'n5-bai-25', unitId: '01-ngu-phap-phan-1' },
  'grammar/25-bai-25-phan-1-luyen-tap': { courseId: 'n5-bai-25', unitId: '01-ngu-phap-phan-1-luyen-tap' },
};

export function n5LegacyTarget(moduleId: ModuleId | string, unitId: string): N5LegacyTarget | null {
  return N5_LEGACY_UNITS[`${moduleId}/${unitId}`] ?? null;
}
