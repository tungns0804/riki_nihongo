import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { COURSE, moduleOf } from '../../core/course/course.config';
import { LanguageStore } from '../../core/i18n/language-store';
import { T } from '../../core/i18n/t';
import type { ModuleId } from '../../core/models/content.model';
import { ContentStore } from '../../core/services/content-store';
import { ProgressStore } from '../../core/services/progress-store';
import { loadUnit } from '../../core/services/unit-loader';
import { PracticeSetup } from '../shared/practice-setup/practice-setup';
import { TestStart } from '../shared/test-start/test-start';
import { KanjiComposition } from '../shared/word-breakdown/kanji-composition';
import { WordBreakdown } from '../shared/word-breakdown/word-breakdown';
import { UnitPager } from '../shared/unit-pager/unit-pager';

/**
 * Một bài kanji: mỗi chữ là một thẻ riêng chứ không phải một dòng bảng.
 *
 * Lý do không dùng bảng như bài từ vựng: một chữ có tới bốn nhóm thông tin dài ngắn
 * rất khác nhau (âm On, âm Kun, nghĩa, và một danh sách từ ghép). Nhồi vào một hàng
 * thì hàng nào cũng cao khác nhau và mắt không bám được cột.
 *
 * Màn hình này cũng nhận bài dạng ĐỀ: BTVN của một bài kanji là bài CON của nó, và
 * route của phần Kanji chỉ có một màn hình chi tiết duy nhất (xem app.routes.ts). Khi
 * đó cả trang chỉ có khung bắt đầu làm đề, y như BTVN bên phần Từ vựng.
 */
@Component({
  selector: 'app-kanji-detail',
  imports: [RouterLink, T, PracticeSetup, TestStart, UnitPager, WordBreakdown, KanjiComposition],
  templateUrl: './kanji-detail.html',
  styleUrl: './kanji-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiDetail {
  private readonly lang = inject(LanguageStore);
  private readonly content = inject(ContentStore);
  private readonly progress = inject(ProgressStore);

  protected readonly t = this.lang.t.bind(this.lang);

  readonly id = input.required<string>();
  readonly moduleId = input.required<ModuleId>();

  protected readonly course = inject(COURSE);
  protected readonly module = computed(() => moduleOf(this.moduleId()));

  private readonly resource = loadUnit(this.moduleId, this.id);
  protected readonly unit = this.resource.unit;
  protected readonly loading = this.resource.loading;
  protected readonly notFound = this.resource.notFound;

  protected readonly entries = computed(() => this.unit()?.kanji ?? []);

  /**
   * Từ ghép đang mở phần tách chữ (`<id thẻ>:<id từ>`), null = không mở. Mỗi lúc một từ:
   * mở từ khác thì từ trước tự đóng, trang không dài ra vô tận. Sang bài khác thì đóng.
   */
  protected readonly openWord = linkedSignal<string, string | null>({
    source: () => this.id(),
    computation: () => null,
  });

  /** Thẻ đang mở phần cấu tạo chữ (id thẻ), null = không mở. Sang bài khác thì đóng. */
  protected readonly openChar = linkedSignal<string, string | null>({
    source: () => this.id(),
    computation: () => null,
  });

  /**
   * Khung luyện tập đang luyện chữ hay từ ghép, và từ ghép của chữ nào — ràng buộc hai
   * chiều với khung, để nút trên từng thẻ chữ chọn sẵn được. Sang bài khác thì về mặc định.
   */
  protected readonly practiceTarget = linkedSignal<string, 'kanji' | 'words'>({
    source: () => this.id(),
    computation: () => 'kanji',
  });
  protected readonly practiceChar = linkedSignal<string, string | null>({
    source: () => this.id(),
    computation: () => null,
  });

  private readonly setupRef = viewChild('setup', { read: ElementRef });

  /**
   * "Luyện từ của chữ này": chọn sẵn luyện từ ghép của đúng chữ đó rồi cuộn lên khung
   * luyện tập — người học vẫn chọn được chiều hỏi trước khi bấm Bắt đầu.
   */
  protected practiceWordsOf(char: string): void {
    this.practiceTarget.set('words');
    this.practiceChar.set(char);
    (this.setupRef()?.nativeElement as HTMLElement | undefined)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  protected toggleChar(entryId: string): void {
    this.openChar.update((current) => (current === entryId ? null : entryId));
  }

  protected toggleWord(key: string): void {
    this.openWord.update((current) => (current === key ? null : key));
  }

  /**
   * BTVN của bài này. Lấy từ DANH MỤC chứ không tải nội dung: trang bài chỉ cần tên và
   * số câu để vẽ một cái nút, còn câu hỏi thì đợi lúc bấm vào mới tải.
   *
   * Bài kanji không chia cụm như bài từ vựng, nên BTVN đứng thành một khối riêng ngay
   * trên khung luyện tập chứ không nằm trên dòng của cụm nào.
   */
  protected readonly homework = computed(() =>
    this.content.childrenOf(this.moduleId(), this.id()),
  );

  /** Số lần đã làm một BTVN, như nút BTVN bên trang từ vựng. */
  protected attemptsOf(unitId: string): number {
    return this.progress.of(unitId)?.attempts ?? 0;
  }

  /** Bài mẹ của bài đang mở (BTVN thì về đúng bài kanji của nó, không về danh sách). */
  protected readonly parentId = computed(() => this.unit()?.parent ?? '');

  protected readonly backLink = computed(() => {
    const moduleLink = ['/', this.course.id, this.module().path];
    const parent = this.parentId();
    return parent ? [...moduleLink, parent] : moduleLink;
  });
}
