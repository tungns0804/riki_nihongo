import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { COURSE, moduleOf } from '../../core/course/course.config';
import { markedParts } from '../../core/grammar/grammar-marks';
import { hasSlots } from '../../core/grammar/grammar-structure';
import { LanguageStore } from '../../core/i18n/language-store';
import { T } from '../../core/i18n/t';
import type { GrammarExample, GrammarPoint, ModuleId } from '../../core/models/content.model';
import { ContentStore } from '../../core/services/content-store';
import { readJson, writeJson } from '../../core/services/local-storage';
import { loadUnit } from '../../core/services/unit-loader';
import { GrammarCheck } from '../shared/grammar-check/grammar-check';
import { GrammarStructure } from '../shared/grammar-structure/grammar-structure';
import { PracticeSetup } from '../shared/practice-setup/practice-setup';
import { TestStart } from '../shared/test-start/test-start';
import { UnitPager } from '../shared/unit-pager/unit-pager';

const PATTERN_KEY = 'riki:grammar-show-pattern';
const READING_KEY = 'riki:grammar-show-reading';

/** Khoá hai mục không phải mẫu ngữ pháp trên thanh mục lục, xem `GrammarDetail.railSections`. */
const QUICK_SECTION = 'quick';
const PRACTICE_SECTION = 'practice';

/** "Bài 6", "Bài 12 · Phần 1" → 6, 12: số vẽ thành ô to ở đầu trang. Tên khác thì không có ô. */
const LESSON_NUMBER = /^Bài\s+(\d+)\b/u;

/**
 * Một bài ngữ pháp — dùng cho cả phần "Ngữ pháp" và phần "Ngữ pháp MIMIKARA
 * OBOERU": hai giáo trình khác nhau nhưng cùng một hình dạng dữ liệu.
 *
 * Đây là trang LÝ THUYẾT, dài nhất trong cả ứng dụng: một bài có năm mẫu, mỗi mẫu
 * vài cách dùng, mỗi cách dùng vài ví dụ. Vì thế đầu trang có bảng "Tóm tắt ngữ
 * pháp" — Ý nghĩa và Cấu trúc của từng mẫu, như slide tổng hợp cuối bài giảng — để
 * nắm cả bài trước khi đọc chi tiết. Bấm tên mẫu trong bảng thì cuộn tới mẫu đó.
 *
 * Một bài của phần này có thể là ĐỀ thay vì lý thuyết ("Đề thi thật ôn tập N4" —
 * `"kind": "test"` trong meta.json). Trên website Riki đó là một bài nằm giữa các bài
 * ngữ pháp chứ không phải một phần riêng, nên nó vào đúng chỗ này trong menu: trang
 * bài khi đó chỉ có khung bắt đầu làm đề (xem TestStart), phần lý thuyết bên dưới
 * không có gì để hiện.
 *
 * Để hiểu nhanh (theo minano_nihongo, 2026-12-11): bảng "Tóm tắt 30 giây" ở đầu trang (mỗi
 * mẫu một công thức + một câu + lỗi dễ sai), công thức tô màu theo vai trò
 * (`GrammarStructure`), phần mẫu tô trong câu ví dụ (`core/grammar/grammar-marks.ts`), ba
 * câu "Kiểm tra nhanh" dưới mỗi mẫu (`GrammarCheck`) và thanh mục lục dính đi theo suốt
 * trang. Sơ đồ mẫu ngữ pháp của minano KHÔNG chép: chúng viết riêng cho từng bài Minna.
 */
@Component({
  selector: 'app-grammar-detail',
  imports: [RouterLink, T, GrammarCheck, GrammarStructure, PracticeSetup, TestStart, UnitPager],
  templateUrl: './grammar-detail.html',
  styleUrl: './grammar-detail.css',
  host: { '(window:scroll)': 'onScroll()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GrammarDetail {
  private readonly lang = inject(LanguageStore);
  private readonly content = inject(ContentStore);

  protected readonly t = this.lang.t.bind(this.lang);

  readonly id = input.required<string>();
  readonly moduleId = input.required<ModuleId>();

  protected readonly course = inject(COURSE);
  protected readonly module = computed(() => moduleOf(this.moduleId()));

  private readonly resource = loadUnit(this.moduleId, this.id);
  protected readonly unit = this.resource.unit;
  protected readonly loading = this.resource.loading;
  protected readonly notFound = this.resource.notFound;

  protected readonly points = computed(() => this.unit()?.points ?? []);

  /**
   * Đề luyện tập đi kèm bài (bài con, `"parent"` trỏ về bài này). PDF của Riki in các
   * 問題 ngay dưới từng mẫu; ở đây gom thành một đề để làm cả lượt rồi chấm.
   */
  protected readonly exercises = computed(() =>
    this.content.childrenOf(this.moduleId(), this.id()),
  );

  /** Bài mẹ của bài đang mở (đề luyện tập thì về đúng bài lý thuyết của nó, không về danh sách). */
  protected readonly parentId = computed(() => this.unit()?.parent ?? '');

  protected readonly backLink = computed(() => {
    const moduleLink = ['/', this.course.id, this.module().path];
    const parent = this.parentId();
    return parent ? [...moduleLink, parent] : moduleLink;
  });

  /** Số bài cho ô số ở đầu trang ("Bài 6" → 6); bài tên khác thì null. */
  protected readonly lessonNumber = computed(() => {
    const match = LESSON_NUMBER.exec(this.unit()?.name ?? '');
    return match ? Number(match[1]) : null;
  });

  // --- Công tắc hiển thị: nhớ giữa các bài -----------------------------------

  /**
   * Tô phần mẫu ngữ pháp trong câu ví dụ. Bật sẵn: người đã quen mẫu muốn tự tìm ra nó
   * trong câu thì tắt đi một lần là xong.
   */
  protected readonly showPattern = signal(readJson<boolean>(PATTERN_KEY, true) !== false);

  /** Dòng cách đọc dưới câu ví dụ. Tắt đi là tự đọc chữ Hán — luyện kanji ngay trong câu. */
  protected readonly showReading = signal(readJson<boolean>(READING_KEY, true) !== false);

  protected togglePattern(event: Event): void {
    this.showPattern.set((event.target as HTMLInputElement).checked);
    writeJson(PATTERN_KEY, this.showPattern());
  }

  protected toggleReading(event: Event): void {
    this.showReading.set((event.target as HTMLInputElement).checked);
    writeJson(READING_KEY, this.showReading());
  }

  /** Câu cắt quanh phần mẫu để tô; tắt tô thì cả câu là một mảnh. */
  protected marked(text: string, point: GrammarPoint): { text: string; hit: boolean }[] {
    return this.showPattern() ? markedParts(text, point.structures) : [{ text, hit: false }];
  }

  /** Câu ví dụ đầu tiên của mẫu, cho bảng "Tóm tắt 30 giây". */
  protected firstExample(point: GrammarPoint): GrammarExample | null {
    return point.usages[0]?.examples[0] ?? null;
  }

  /** Chú giải màu chỉ hiện khi có công thức nào tô màu chỗ trống (bài số đếm thì không). */
  protected readonly showLegend = computed(() => hasSlots(this.points().flatMap((point) => point.structures)));

  // --- Thanh mục lục dính -----------------------------------------------------

  /** Các mục của thanh mục lục, đúng thứ tự trên trang: tóm tắt, luyện tập, từng mẫu. */
  protected readonly railSections = computed(() => [
    { key: QUICK_SECTION, index: '⚡', label: this.t('grammar.overview'), jp: false },
    { key: PRACTICE_SECTION, index: '✍', label: this.t('practice.setup'), jp: false },
    ...this.points().map((point, i) => ({ key: point.id, index: String(i + 1), label: point.title, jp: true })),
  ]);

  /** Mục đang đọc — mục cuối cùng có mép trên đã cuộn qua dưới header. */
  protected readonly activeSection = signal<string>(QUICK_SECTION);

  private sectionElementId(key: string): string {
    return key === QUICK_SECTION || key === PRACTICE_SECTION ? `grammar-${key}` : `point-${key}`;
  }

  /**
   * Cuộn tới một mục. Tự viết thay vì dựa vào `fragment` của router: neo bằng fragment sẽ
   * ghi thêm một mục vào lịch sử duyệt cho MỖI lần bấm, và người dùng phải bấm Back cả chục
   * lần mới ra khỏi trang. Cũng không dùng href="#…": bản chạy bằng file:// định tuyến
   * bằng dấu # nên href đó bị hiểu là một đường dẫn khác.
   */
  protected scrollToSection(key: string): void {
    document.getElementById(this.sectionElementId(key))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private scrollFrame = 0;

  /**
   * Theo dõi mục đang đọc khi cuộn, gộp mỗi khung hình một lần: trang có tối đa chục mục,
   * đọc vị trí từng cái mỗi khung hình là đủ rẻ — mà IntersectionObserver lại khó trả lời
   * đúng câu "mục nào đang ở trên cùng" khi một mục dài hơn cả màn hình.
   */
  protected onScroll(): void {
    if (this.scrollFrame || this.points().length === 0) return;
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = 0;
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
      const line = header + 120;
      const keys = this.railSections().map((section) => section.key);
      let active = keys[0];
      for (const key of keys) {
        const element = document.getElementById(this.sectionElementId(key));
        if (element && element.getBoundingClientRect().top <= line) active = key;
      }
      // Cuộn chạm đáy trang thì mục cuối là mục đang đọc, dù nó ngắn không chạm được vạch.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        active = keys[keys.length - 1];
      }
      if (active === this.activeSection()) return;
      this.activeSection.set(active);
      // Dải mục lục ngang (màn hình hẹp) cuộn theo để mục đang đọc luôn trong tầm nhìn.
      // Đợi một khung hình cho Angular gắn lớp is-active vào đúng nút mới.
      requestAnimationFrame(() => {
        const link = document.querySelector<HTMLElement>('.grammar-rail .rail-link.is-active');
        const list = link?.closest<HTMLElement>('.rail-list');
        if (!link || !list || list.scrollWidth <= list.clientWidth) return;
        list.scrollTo({ left: link.offsetLeft - list.clientWidth / 2 + link.clientWidth / 2 });
      });
    });
  }
}
