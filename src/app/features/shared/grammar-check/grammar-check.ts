import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';

import { GrammarCheckQuestion, grammarCheck } from '../../../core/grammar/grammar-check';
import { LanguageStore } from '../../../core/i18n/language-store';
import type { GrammarPoint } from '../../../core/models/content.model';
import { shuffle } from '../../../core/utils/random';

/**
 * Khối "Kiểm tra nhanh" dưới mỗi mẫu ngữ pháp — xem `core/grammar/grammar-check.ts`.
 * Gập sẵn: chỉ dựng câu hỏi khi người học mở ra, và mở ra lần nào là một bộ câu mới.
 * Chép từ minano_nihongo (shared/grammar-check).
 *
 * Câu hỏi KHÔNG hiện dòng cách đọc của câu ví dụ: cách đọc chứa nguyên phần mẫu bị khoét,
 * hiện ra là lộ đáp án. Trả lời xong thì có bản dịch.
 */
@Component({
  selector: 'app-grammar-check',
  templateUrl: './grammar-check.html',
  styleUrl: './grammar-check.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GrammarCheck {
  readonly point = input.required<GrammarPoint>();
  readonly lessonPoints = input.required<readonly GrammarPoint[]>();

  private readonly lang = inject(LanguageStore);
  protected readonly t = this.lang.t.bind(this.lang);

  /** Đổi số này là dựng bộ câu mới (nút "Làm lại"). */
  private readonly round = signal(0);
  protected readonly open = signal(false);

  protected readonly questions = computed<GrammarCheckQuestion[]>(() => {
    this.round();
    return this.open() ? grammarCheck(this.point(), this.lessonPoints(), shuffle) : [];
  });

  /** Có câu nào hỏi được không — không thì không hiện khối này (dựng thử với thứ tự cố định). */
  protected readonly available = computed(
    () => grammarCheck(this.point(), this.lessonPoints(), (items) => [...items]).length > 0,
  );

  protected readonly index = signal(0);
  protected readonly picked = signal<string | null>(null);
  protected readonly right = signal(0);

  protected readonly current = computed(() => this.questions()[this.index()] ?? null);
  protected readonly done = computed(
    () => this.questions().length > 0 && this.index() >= this.questions().length,
  );

  protected toggle(event: Event): void {
    const opened = (event.target as HTMLDetailsElement).open;
    if (opened && !this.open()) this.restart();
    this.open.set(opened);
  }

  protected choose(choice: string): void {
    const question = this.current();
    if (!question || this.picked() !== null) return;
    this.picked.set(choice);
    if (choice === question.answer) this.right.update((n) => n + 1);
  }

  protected next(): void {
    this.picked.set(null);
    this.index.update((i) => i + 1);
  }

  protected restart(): void {
    this.round.update((n) => n + 1);
    this.index.set(0);
    this.picked.set(null);
    this.right.set(0);
  }
}
