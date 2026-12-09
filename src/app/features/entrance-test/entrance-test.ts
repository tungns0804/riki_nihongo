import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { COURSE, moduleIn } from '../../core/course/course.config';
import { LanguageStore } from '../../core/i18n/language-store';
import { T } from '../../core/i18n/t';
import type { ModuleId, UnitIndexEntry } from '../../core/models/content.model';
import { buildQuestions, testConfig } from '../../core/practice/build-questions';
import { ContentStore } from '../../core/services/content-store';
import { PracticeSessionStore } from '../../core/services/practice-session-store';
import { ProgressStore } from '../../core/services/progress-store';

/**
 * Bài kiểm tra nhập môn N3.
 *
 * Khác mọi phần còn lại ở chỗ nó KHÔNG có màn hình chi tiết: xem trước đề thì bài
 * kiểm tra đầu vào không còn đo được gì. Bấm bắt đầu là vào thẳng màn hình làm bài,
 * và kết quả chấm theo từng kỹ năng ở màn hình kết quả.
 *
 * Đề không bị trộn câu (xem `buildQuestions`) và không giới hạn số câu: một bài
 * kiểm tra phải giữ nguyên như người ra đề đã sắp.
 */
@Component({
  selector: 'app-entrance-test',
  imports: [RouterLink, T],
  templateUrl: './entrance-test.html',
  styleUrl: './entrance-test.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntranceTest {
  private readonly content = inject(ContentStore);
  private readonly session = inject(PracticeSessionStore);
  private readonly progress = inject(ProgressStore);
  private readonly router = inject(Router);
  private readonly lang = inject(LanguageStore);
  private readonly course = inject(COURSE);

  protected readonly t = this.lang.t.bind(this.lang);

  /** Trang của học phần (`/n3-junbi`): "Về trang học phần" dẫn về đây, không về trang gốc chọn học phần. */
  protected readonly courseHome = ['/', this.course.id];

  readonly moduleId = input.required<ModuleId>();

  protected readonly module = computed(() => moduleIn(this.course, this.moduleId()));
  protected readonly status = this.content.status;
  protected readonly errorKey = this.content.errorKey;

  protected readonly tests = computed(() => this.content.unitsOf(this.moduleId()));

  /** Id đề đang được tải sau khi bấm bắt đầu — để khoá nút và báo đang chờ. */
  protected readonly starting = signal<string | null>(null);

  constructor() {
    void this.content.loadIndex();
  }

  protected bestPercent(unitId: string): number | null {
    return this.progress.bestPercent(unitId);
  }

  protected async start(entry: UnitIndexEntry): Promise<void> {
    if (this.starting()) return;
    this.starting.set(entry.id);

    try {
      const unit = await this.content.getUnit(entry.moduleId, entry.id);
      if (!unit) return;

      const config = testConfig(unit);
      const questions = buildQuestions(unit, config);
      if (questions.length === 0) return;

      this.session.start(config, questions, null);
      // Địa chỉ nói rõ đang làm đề nào (/n3-junbi/test/de-1/test-run), cùng kiểu với các bài khác.
      await this.router.navigate(['/', this.course.id, this.module().path, unit.id, 'test-run']);
    } finally {
      this.starting.set(null);
    }
  }

  protected reload(): void {
    void this.content.loadIndex(true);
  }
}
