import { InjectionToken } from '@angular/core';

import type { MessageKey } from '../i18n/messages';
import { MODULE_IDS, ModuleId, UnitKind } from '../models/content.model';

/**
 * Định nghĩa các học phần và các phần học của chúng.
 *
 * Đây là chỗ DUY NHẤT mô tả một phần học: đường dẫn, biểu tượng, khoá thông điệp,
 * hình dạng dữ liệu và tên thư mục nguồn. Thanh điều hướng, trang chủ và bộ định
 * tuyến đều đọc từ đây, nên thêm một phần mới là thêm một dòng ở bảng dưới chứ không
 * phải sửa năm chỗ. Script sinh nội dung giữ một bản sao ngắn (không import được file
 * TypeScript) — xem `COURSES` trong scripts/generate-content.mjs.
 */

/**
 * Cấp độ JLPT của học phần. Trang chọn học phần, thanh bên và bộ chọn học phần chia
 * học phần theo cấp này. N3 là nội dung gốc của trang; N4 và N5 chuyển từ riki_n4 sang.
 */
export type CourseLevel = 'N3' | 'N4' | 'N5';

/** Thứ tự các cấp trên màn hình: cấp đang học chính (N3) trước, rồi lùi xuống. */
export const LEVELS: readonly CourseLevel[] = ['N3', 'N4', 'N5'];

export interface CourseDef {
  /**
   * Cũng là đoạn đầu của địa chỉ (`/n3-junbi/vocabulary`) và tên thư mục nội dung
   * (`data-source/n3-junbi/`, `public/content/n3-junbi/`).
   */
  id: string;
  /**
   * Biểu tượng trên thẻ: một chữ Hán, hoặc số bài với học phần là một bài học của Riki
   * (`26`) — mười mấy bài cùng một chữ 課 thì không phân biệt được bài nào với bài nào.
   */
  icon: string;
  level: CourseLevel;
  /** Tên đầy đủ: thẻ ở trang gốc, tiêu đề trang của học phần, tiêu đề tab. */
  nameKey: MessageKey;
  /**
   * Tên ngắn cho chỗ chỉ đủ một dòng: thanh bên, nút chọn học phần trên breadcrumb.
   * Tên bài của Riki ("Bài 26 : Cách hình thành và sử dụng んです") không vừa mấy chỗ
   * đó. Không khai thì dùng `nameKey`.
   */
  shortKey?: MessageKey;
  descKey: MessageKey;
  /** 'active' = đang học được; 'soon' = đã có trong lộ trình của Riki nhưng chưa làm. */
  status: 'active' | 'soon';
  /**
   * Các phần học của học phần, theo thứ tự trên menu. Học phần "Sắp có" để rỗng.
   *
   * Khai theo từng học phần chứ không dùng chung bảy phần: BTVN chỉ là bài tập về
   * nhà, hiện đủ bảy thẻ thì sáu thẻ nằm "chưa có nội dung" mãi mãi, và người học
   * tưởng học phần đang soạn dở.
   */
  modules: readonly ModuleId[];
  /**
   * Tên riêng của phần học trong học phần này, đè lên `labelKey` chung của MODULES.
   *
   * Bài học N4 của Riki gọi phần học theo tên mục trên web ("Từ Vựng Cải Thiện",
   * "Kanji - Hiền sensei"), còn tên chung là "Từ vựng", "KANJI". Chỉ đè tên đầy đủ:
   * thanh bên vẫn dùng tên ngắn chung, tên đầy đủ hiện khi rê chuột.
   */
  moduleLabels?: Partial<Record<ModuleId, MessageKey>>;
}

/**
 * Các mục của một bài học N4 / N5 trên web Riki, đúng thứ tự trong bài, và tên Riki đặt
 * cho từng mục ở N4. Mọi bài (Bài 26, Bài 27…, Bài 2 N5…) dùng chung. Riki còn hai mục "Luyện Tập" và
 * "Kaiwa - Giáo Viên Nhật": chưa có loại phần học nào chứa được, thêm khi có nội dung.
 */
const LESSON_MODULES: readonly ModuleId[] = ['vocabulary', 'kanji', 'grammar', 'reading', 'listening'];

const LESSON_MODULE_LABELS: Partial<Record<ModuleId, MessageKey>> = {
  vocabulary: 'lesson.vocabulary.label',
  kanji: 'lesson.kanji.label',
  grammar: 'lesson.grammar.label',
  reading: 'lesson.reading.label',
  listening: 'lesson.listening.label',
};

/**
 * Các học phần của website Riki Nihongo, chia theo cấp độ (`level`, xem LEVELS).
 *
 * N3 là nội dung gốc của trang: năm học phần theo đúng thứ tự Riki liệt kê (BTVN N4
 * CHUYÊN SÂU cũng thuộc lộ trình N3 của Riki nên nằm ở đây). N4 và N5 chuyển từ project
 * riki_n4 sang: bài kiểm tra nhập môn N4, rồi từng bài học N4 (Bài 26…) — mỗi bài một
 * học phần, các mục của bài là các phần học của nó. N5 cũng vậy (Bài 2, Bài 4…), thêm
 * chuyên đề số đếm và khoá Combo Kanji N5-N4 (nội dung hiện có là phạm vi N5: Bài 1–25,
 * 125 chữ).
 *
 * Mã học phần N4 / N5 có tiền tố cấp độ (`n4-bai-26`, `n5-bai-2`) để địa chỉ và thư mục nội dung tự
 * nói học phần thuộc cấp nào. Tiến độ đã học bên riki_n4 tự chuyển sang mã mới — xem
 * core/services/n4-migration.ts.
 *
 * Học phần chưa làm VẪN hiện trong bộ chọn, mờ đi kèm nhãn "Sắp có": người học phải
 * thấy trang gồm những học phần nào ngay từ đầu, ẩn đi thì trang trông như chỉ có
 * đúng những khoá đã làm.
 */
export const COURSES: readonly CourseDef[] = [
  // ── N3 ── 準備 · 基本 · 深 (chuyên sâu) · 対策 · 模試 (luyện đề)
  {
    id: 'n3-junbi',
    icon: '準',
    level: 'N3',
    nameKey: 'course.n3-junbi.name',
    descKey: 'course.n3-junbi.desc',
    status: 'active',
    modules: MODULE_IDS,
  },
  {
    id: 'btvn-co-ban',
    icon: '基',
    level: 'N3',
    nameKey: 'course.btvn-co-ban.name',
    descKey: 'course.btvn-co-ban.desc',
    status: 'active',
    modules: ['vocabulary', 'kanji', 'grammar'],
  },
  {
    id: 'btvn-n4-chuyen-sau',
    icon: '深',
    level: 'N3',
    nameKey: 'course.btvn-n4-chuyen-sau.name',
    descKey: 'course.btvn-n4-chuyen-sau.desc',
    status: 'active',
    modules: ['vocabulary', 'kanji', 'grammar'],
  },
  {
    id: 'n3-taisaku',
    icon: '策',
    level: 'N3',
    nameKey: 'course.n3-taisaku.name',
    descKey: 'course.soon.desc',
    status: 'soon',
    modules: [],
  },
  {
    id: 'n3-luyen-de',
    icon: '模',
    level: 'N3',
    nameKey: 'course.n3-luyen-de.name',
    descKey: 'course.soon.desc',
    status: 'soon',
    modules: [],
  },

  // ── N4 ──
  {
    id: 'n4-kiem-tra-nhap-mon',
    icon: '試',
    level: 'N4',
    nameKey: 'course.n4-kiem-tra-nhap-mon.name',
    shortKey: 'course.n4-kiem-tra-nhap-mon.short',
    descKey: 'course.n4-kiem-tra-nhap-mon.desc',
    status: 'active',
    modules: ['entrance-test'],
    moduleLabels: { 'entrance-test': 'module.entrance-test.labelN4' },
  },
  {
    id: 'n4-bai-26',
    icon: '26',
    level: 'N4',
    nameKey: 'course.n4-bai-26.name',
    shortKey: 'course.n4-bai-26.short',
    descKey: 'course.n4-bai-26.desc',
    status: 'active',
    modules: LESSON_MODULES,
    moduleLabels: LESSON_MODULE_LABELS,
  },
  {
    id: 'n4-bai-27',
    icon: '27',
    level: 'N4',
    nameKey: 'course.n4-bai-27.name',
    shortKey: 'course.n4-bai-27.short',
    descKey: 'course.n4-bai-27.desc',
    status: 'active',
    modules: LESSON_MODULES,
    moduleLabels: LESSON_MODULE_LABELS,
  },
  {
    id: 'n4-bai-50',
    icon: '50',
    level: 'N4',
    nameKey: 'course.n4-bai-50.name',
    shortKey: 'course.n4-bai-50.short',
    descKey: 'course.n4-bai-50.desc',
    status: 'active',
    modules: LESSON_MODULES,
    moduleLabels: LESSON_MODULE_LABELS,
  },

  // ── N5 ──
  // Như N4: mỗi bài học N5 của Riki là một học phần, các mục của bài (từ vựng, kanji,
  // ngữ pháp, đọc hiểu, nghe hiểu) là các phần học. Không đè tên phần học như N4: tài
  // liệu N5 của Riki gọi các mục bằng tên chung ("Kanji", "Đọc hiểu").
  // Trước đây mọi bài N5 nằm chung học phần `n5-bai-hoc` — xem n5-legacy.ts.
  {
    id: 'n5-bai-2',
    icon: '2',
    level: 'N5',
    nameKey: 'course.n5-bai-2.name',
    shortKey: 'course.n5-bai-2.short',
    descKey: 'course.n5-bai-2.desc',
    status: 'active',
    modules: LESSON_MODULES,
  },
  {
    id: 'n5-bai-4',
    icon: '4',
    level: 'N5',
    nameKey: 'course.n5-bai-4.name',
    shortKey: 'course.n5-bai-4.short',
    descKey: 'course.n5-bai-4.desc',
    status: 'active',
    modules: LESSON_MODULES,
  },
  {
    id: 'n5-bai-11',
    icon: '11',
    level: 'N5',
    nameKey: 'course.n5-bai-11.name',
    shortKey: 'course.n5-bai-11.short',
    descKey: 'course.n5-bai-11.desc',
    status: 'active',
    modules: LESSON_MODULES,
  },
  {
    id: 'n5-bai-12',
    icon: '12',
    level: 'N5',
    nameKey: 'course.n5-bai-12.name',
    shortKey: 'course.n5-bai-12.short',
    descKey: 'course.n5-bai-12.desc',
    status: 'active',
    modules: LESSON_MODULES,
  },
  {
    id: 'n5-bai-13',
    icon: '13',
    level: 'N5',
    nameKey: 'course.n5-bai-13.name',
    shortKey: 'course.n5-bai-13.short',
    descKey: 'course.n5-bai-13.desc',
    status: 'active',
    modules: LESSON_MODULES,
  },
  {
    id: 'n5-bai-14',
    icon: '14',
    level: 'N5',
    nameKey: 'course.n5-bai-14.name',
    shortKey: 'course.n5-bai-14.short',
    descKey: 'course.n5-bai-14.desc',
    status: 'active',
    modules: LESSON_MODULES,
  },
  {
    id: 'n5-bai-25',
    icon: '25',
    level: 'N5',
    nameKey: 'course.n5-bai-25.name',
    shortKey: 'course.n5-bai-25.short',
    descKey: 'course.n5-bai-25.desc',
    status: 'active',
    modules: LESSON_MODULES,
  },
  {
    // Chuyên đề số đếm của Riki, không gắn với số bài nào.
    id: 'n5-so-dem',
    icon: '数',
    level: 'N5',
    nameKey: 'course.n5-so-dem.name',
    shortKey: 'course.n5-so-dem.short',
    descKey: 'course.n5-so-dem.desc',
    status: 'active',
    modules: ['vocabulary', 'grammar'],
  },
  {
    // Khoá kanji sơ cấp riêng của Riki: chỉ một phần Kanji, mỗi bài 5 thẻ chữ; đề trắc
    // nghiệm của bài là bài con của bài thẻ. Tên có "N4" vì khoá đi tới hết N4, nhưng
    // nội dung đã có là Bài 1–25 (125 chữ N5), nên xếp ở N5.
    id: 'combo-kanji-n5-n4',
    icon: '字',
    level: 'N5',
    nameKey: 'course.combo-kanji-n5-n4.name',
    shortKey: 'course.combo-kanji-n5-n4.short',
    descKey: 'course.combo-kanji-n5-n4.desc',
    status: 'active',
    modules: ['kanji'],
  },
];

/** Các học phần của một cấp độ, đúng thứ tự trong COURSES. */
export function coursesOfLevel(level: CourseLevel): CourseDef[] {
  return COURSES.filter((course) => course.level === level);
}

/** Tên ngắn của học phần (thanh bên, bộ chọn học phần); không có thì tên đầy đủ. */
export function shortKeyOf(course: CourseDef): MessageKey {
  return course.shortKey ?? course.nameKey;
}

/**
 * Chỗ đến khi chọn một học phần: thẻ ở trang gốc, menu ở trang gốc, bộ chọn học phần.
 *
 * Học phần chỉ có MỘT phần học (Bài kiểm tra nhập môn N4) thì vào thẳng phần đó: trang
 * của học phần chỉ có đúng một thẻ cùng tên, bấm qua nó là một cú bấm thừa.
 */
export function courseEntryLink(course: CourseDef): string[] {
  return course.modules.length === 1
    ? ['/', course.id, moduleOf(course.modules[0]).path]
    : ['/', course.id];
}

/** Học phần dùng khi địa chỉ không nói gì và trình duyệt cũng chưa nhớ học phần nào. */
export const DEFAULT_COURSE: CourseDef = COURSES[0];

/** Học phần ĐANG HỌC ĐƯỢC có id này; null nếu không có, hoặc mới ở mức "Sắp có". */
export function courseById(id: unknown): CourseDef | null {
  return COURSES.find((course) => course.id === id && course.status === 'active') ?? null;
}

/**
 * Học phần của cây route đang mở, cấp ở route cha của từng học phần (xem app.routes.ts).
 *
 * Đi qua DI chứ không qua input của route: ContentStore, ProgressStore và các guard
 * cũng cần biết học phần, mà chúng không có input nào để nhận.
 */
export const COURSE = new InjectionToken<CourseDef>('COURSE');

export interface ModuleDef {
  id: ModuleId;
  /** Đoạn địa chỉ sau học phần, ví dụ `vocabulary` trong `/n3-junbi/vocabulary`. */
  path: string;
  /** Một chữ Hán làm biểu tượng. Chọn chữ nói đúng nội dung phần đó. */
  icon: string;
  labelKey: MessageKey;
  /** Nhãn ngắn dùng trên thanh điều hướng, nơi không đủ chỗ cho tên đầy đủ. */
  shortKey: MessageKey;
  descKey: MessageKey;
  /** Khoá đếm số bài, ví dụ "12 bài" / "3 bài đọc". */
  unitKey: MessageKey;
  kind: UnitKind;
  /** Thư mục nguồn trong `data-source/<học phần>/`. */
  folder: string;
  /**
   * Phần này có màn hình luyện tập sinh câu hỏi từ dữ liệu không.
   *
   * Từ vựng / kanji / ngữ pháp thì có: câu hỏi dựng được từ chính bảng dữ liệu.
   * Đọc, nghe và bài kiểm tra thì không cần — câu hỏi đã nằm sẵn trong nội dung.
   */
  practice: boolean;
}

export const MODULES: readonly ModuleDef[] = [
  {
    id: 'entrance-test',
    path: 'test',
    icon: '試',
    labelKey: 'module.entrance-test.label',
    shortKey: 'module.entrance-test.short',
    descKey: 'module.entrance-test.desc',
    unitKey: 'module.entrance-test.unit',
    kind: 'test',
    folder: 'entrance-test',
    practice: false,
  },
  {
    id: 'vocabulary',
    path: 'vocabulary',
    icon: '語',
    labelKey: 'module.vocabulary.label',
    shortKey: 'module.vocabulary.short',
    descKey: 'module.vocabulary.desc',
    unitKey: 'module.vocabulary.unit',
    kind: 'vocabulary',
    folder: 'vocabulary',
    practice: true,
  },
  {
    id: 'kanji',
    path: 'kanji',
    icon: '漢',
    labelKey: 'module.kanji.label',
    shortKey: 'module.kanji.short',
    descKey: 'module.kanji.desc',
    unitKey: 'module.kanji.unit',
    kind: 'kanji',
    folder: 'kanji',
    practice: true,
  },
  {
    id: 'grammar',
    path: 'grammar',
    icon: '文',
    labelKey: 'module.grammar.label',
    shortKey: 'module.grammar.short',
    descKey: 'module.grammar.desc',
    unitKey: 'module.grammar.unit',
    kind: 'grammar',
    folder: 'grammar',
    practice: true,
  },
  {
    id: 'reading',
    path: 'reading',
    icon: '読',
    labelKey: 'module.reading.label',
    shortKey: 'module.reading.short',
    descKey: 'module.reading.desc',
    unitKey: 'module.reading.unit',
    kind: 'reading',
    folder: 'reading',
    practice: false,
  },
  {
    id: 'listening',
    path: 'listening',
    icon: '聴',
    labelKey: 'module.listening.label',
    shortKey: 'module.listening.short',
    descKey: 'module.listening.desc',
    unitKey: 'module.listening.unit',
    kind: 'listening',
    folder: 'listening',
    practice: false,
  },
  {
    id: 'mimikara',
    path: 'mimikara',
    icon: '耳',
    labelKey: 'module.mimikara.label',
    shortKey: 'module.mimikara.short',
    descKey: 'module.mimikara.desc',
    unitKey: 'module.mimikara.unit',
    // Cùng hình dạng dữ liệu với phần Ngữ pháp nên dùng chung màn hình chi tiết;
    // tách thành hai module vì đây là giáo trình khác, học song song chứ không nối tiếp.
    kind: 'grammar',
    folder: 'mimikara',
    practice: true,
  },
];

const BY_ID = new Map<ModuleId, ModuleDef>(MODULES.map((module) => [module.id, module]));
const BY_PATH = new Map<string, ModuleDef>(MODULES.map((module) => [module.path, module]));

export function moduleOf(id: ModuleId): ModuleDef {
  const found = BY_ID.get(id);
  // MODULES phủ hết MODULE_IDS nên nhánh này không xảy ra; ném lỗi rõ ràng còn hơn
  // trả về undefined rồi hỏng ở một chỗ xa tít phía sau.
  if (!found) throw new Error(`Module không có trong cấu hình: ${id}`);
  return found;
}

export function moduleByPath(path: string): ModuleDef | null {
  return BY_PATH.get(path) ?? null;
}

/** Các phần học của một học phần, đúng thứ tự khai trong `modules`. */
export function modulesOf(course: CourseDef): ModuleDef[] {
  return course.modules.map((id) => moduleIn(course, id));
}

/**
 * Một phần học như học phần này gọi nó: tên riêng trong `moduleLabels` (nếu có) đè lên
 * tên chung. Màn hình nào hiện tên phần học thì lấy phần học qua đây, không qua
 * `moduleOf`.
 */
export function moduleIn(course: CourseDef, id: ModuleId): ModuleDef {
  const module = moduleOf(id);
  const labelKey = course.moduleLabels?.[id];
  return labelKey ? { ...module, labelKey } : module;
}

/** Kiểm tra lúc khởi động: mọi id khai trong model đều phải có định nghĩa ở đây. */
export const ALL_MODULES_DEFINED = MODULE_IDS.every((id) => BY_ID.has(id));
