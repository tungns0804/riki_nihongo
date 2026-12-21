import { readJson, writeJson } from './local-storage';

/**
 * Chuyển tiến độ đã học bên project riki_n4 (đã gộp vào trang này) sang mã học phần mới.
 *
 * Hai trang cùng nằm trên `tungns0804.github.io` nên dùng chung một localStorage: tiến độ
 * của riki_n4 vẫn còn đó, dưới tiền tố `riki-n4:` và mã học phần cũ (`bai-26`, `n5`…).
 * Lần đầu mở trang sau khi gộp, chép nó sang khoá của trang này với mã mới
 * (`n4-bai-26`, `n5-bai-hoc`…) để người học không mất các lần luyện đã có.
 *
 * - Chỉ chạy MỘT lần (cờ MIGRATED_KEY), và chạy trước khi ứng dụng khởi động (xem
 *   app.config.ts) — ProgressStore đọc localStorage ngay lúc được tạo.
 * - Không xoá khoá cũ: lỡ có gì sai thì dữ liệu gốc vẫn nguyên.
 * - Gộp chứ không ghi đè: bài nào bên này đã có tiến độ (Combo Kanji N5-N4 từng nằm ở
 *   trang này) thì giữ bản đã luyện NHIỀU LẦN hơn.
 * - Giao diện (sáng / tối), ngôn ngữ, âm báo của riki_n4 không chuyển: trang này có cài
 *   đặt riêng của nó, đè lên là đổi giao diện người học đang quen.
 */
const MIGRATED_KEY = 'riki:migrated:riki-n4';

/** Mã học phần cũ bên riki_n4 → mã mới bên trang này. */
const COURSE_ID_MAP: Readonly<Record<string, string>> = {
  'kiem-tra-nhap-mon': 'n4-kiem-tra-nhap-mon',
  'bai-26': 'n4-bai-26',
  'bai-27': 'n4-bai-27',
  'bai-50': 'n4-bai-50',
  // Học phần chung cũ của N5; migrateN5Split chia tiếp nó ra từng bài (n5-split-migration.ts).
  n5: 'n5-bai-hoc',
  'combo-kanji-n5-n4': 'combo-kanji-n5-n4',
};

type ProgressMap = Record<string, { attempts?: number } & Record<string, unknown>>;

export function migrateRikiN4Progress(): void {
  if (readJson<boolean>(MIGRATED_KEY, false) === true) return;

  for (const [oldId, newId] of Object.entries(COURSE_ID_MAP)) {
    // Tiến độ từng bài.
    const source = readJson<ProgressMap | null>(`riki-n4:progress:${oldId}`, null);
    if (source && typeof source === 'object') {
      const targetKey = `riki:progress:${newId}`;
      const target = readJson<ProgressMap>(targetKey, {});
      const merged: ProgressMap = { ...target };
      for (const [unitId, stat] of Object.entries(source)) {
        const existing = target[unitId];
        if (!existing || (stat?.attempts ?? 0) > (existing.attempts ?? 0)) merged[unitId] = stat;
      }
      writeJson(targetKey, merged);
    }

    // Cụm từ vựng đang chọn của từng bài: `riki-n4:vocab-group:<học phần>/<phần>/<bài>`.
    const prefix = `riki-n4:vocab-group:${oldId}/`;
    for (const key of storageKeys()) {
      if (!key.startsWith(prefix)) continue;
      const target = `riki:vocab-group:${newId}/${key.slice(prefix.length)}`;
      if (readJson<unknown>(target, null) === null) writeJson(target, readJson<unknown>(key, null));
    }
  }

  writeJson(MIGRATED_KEY, true);
}

function storageKeys(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? '');
  } catch {
    return [];
  }
}
