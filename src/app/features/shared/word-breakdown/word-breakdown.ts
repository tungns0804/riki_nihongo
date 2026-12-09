import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LanguageStore } from '../../../core/i18n/language-store';
import {
  KanjiDictEntry,
  KanjiDictUnit,
  KanjiDictionary,
  isKanji,
} from '../../../core/services/kanji-dictionary';

interface Part {
  char: string;
  entry: KanjiDictEntry | null;
  /** Bài khác có thẻ của chữ này (bỏ chính bài đang mở). */
  lesson: KanjiDictUnit | null;
}

/**
 * Bấm vào một từ ghép trên thẻ kanji: tách từ thành từng chữ Hán, kèm âm Hán Việt,
 * nghĩa, cách nhớ của mỗi chữ, và một dòng ghép nghĩa kiểu thành ngữ:
 *
 *   責 trách (trách) + 任 nhiệm (giao phó)  →  Trách nhiệm
 *
 * Người Việt nhớ từ Hán qua âm Hán Việt của từng chữ — thấy 責任 = TRÁCH NHIỆM là nhớ
 * luôn nghĩa và mặt chữ. Kana trong từ (任せる) không phải chữ Hán nên không tách.
 */
@Component({
  selector: 'app-word-breakdown',
  imports: [RouterLink],
  template: `
    <div class="breakdown">
      @if (!dictionary.ready()) {
        <p class="muted small">{{ t('breakdown.loading') }}</p>
      } @else {
        <div class="breakdown-head">
          <span class="jp breakdown-word">{{ word() }}</span>
          @if (wordHanViet(); as hv) {
            <span class="breakdown-hv">{{ hv }}</span>
          }
          @if (meaning()) {
            <span class="muted">{{ meaning() }}</span>
          }
        </div>

        @if (parts().length > 1) {
          <!-- Dòng ghép nghĩa: nghĩa từng chữ cộng lại ra nghĩa của cả từ. -->
          <p class="formula">
            @for (part of parts(); track $index; let last = $last) {
              <span class="formula-part">
                <span class="jp">{{ part.char }}</span>
                @if (part.entry?.hanViet) {
                  <b>{{ part.entry!.hanViet.toLowerCase() }}</b>
                }
                @if (shortMeaning(part); as m) {
                  <span class="muted">({{ m }})</span>
                }
              </span>
              @if (!last) {
                <span class="formula-op" aria-hidden="true">+</span>
              }
            }
            @if (meaning()) {
              <span class="formula-op" aria-hidden="true">→</span>
              <span class="formula-result">{{ meaning() }}</span>
            }
          </p>
        }

        <ul class="parts">
          @for (part of parts(); track $index) {
            <li class="part">
              <span class="jp part-char">{{ part.char }}</span>
              <div class="part-body">
                @if (part.entry; as e) {
                  <p class="part-title">
                    @if (e.hanViet) {
                      <span class="part-hv">{{ e.hanViet }}</span>
                    }
                    @if (e.meaning) {
                      <span>{{ e.meaning }}</span>
                    }
                  </p>
                  @if (e.onyomi.length || e.kunyomi.length) {
                    <p class="part-readings small">
                      @if (e.onyomi.length) {
                        <span class="reading"><span class="muted">{{ t('kanji.onyomi') }}</span><span class="jp">{{ e.onyomi.join('・') }}</span></span>
                      }
                      @if (e.kunyomi.length) {
                        <span class="reading"><span class="muted">{{ t('kanji.kunyomi') }}</span><span class="jp">{{ e.kunyomi.join('・') }}</span></span>
                      }
                    </p>
                  }
                  @if (e.mnemonic) {
                    <p class="part-mnemonic small">💡 {{ e.mnemonic }}</p>
                  }
                  @if (part.lesson; as lesson) {
                    <a class="part-link small" [routerLink]="['/', lesson.course, 'kanji', lesson.unit]">
                      {{ t('breakdown.learnIn', { lesson: lessonLabel(lesson) }) }} →
                    </a>
                  }
                } @else {
                  <p class="muted small">{{ t('breakdown.unknown') }}</p>
                }
              </div>
            </li>
          }
        </ul>

        <!-- Tra thêm trên mạng: ví dụ, cách dùng, nét viết của cả từ. -->
        <p class="lookup small">
          <span class="muted">{{ t('breakdown.lookup') }}</span>
          <a [href]="maziiUrl()" target="_blank" rel="noopener">Mazii</a>
          <a [href]="jishoUrl()" target="_blank" rel="noopener">Jisho</a>
        </p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      flex-basis: 100%;
    }

    .breakdown {
      display: flex;
      flex-direction: column;
      gap: var(--sp-3);
      margin: 6px 0 4px;
      padding: var(--sp-3) var(--sp-4);
      border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
      border-radius: var(--radius);
      background: var(--accent-soft);
      animation: rise-in 0.2s var(--ease) backwards;
    }

    .breakdown p {
      margin: 0;
    }

    .breakdown-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px var(--sp-3);
    }

    .breakdown-word {
      font-size: var(--fs-xl);
      font-weight: 650;
    }

    .breakdown-hv {
      color: var(--accent);
      font-weight: 700;
      letter-spacing: 0.03em;
    }

    .formula {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px;
      padding: 8px 12px;
      border-radius: var(--radius-sm);
      background: var(--bg-elevated);
      line-height: 1.6;
    }

    .formula-part {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px;
    }

    .formula-op {
      color: var(--accent);
      font-weight: 700;
    }

    .formula-result {
      font-weight: 650;
    }

    .parts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
      gap: var(--sp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .part {
      display: flex;
      gap: var(--sp-3);
      padding: var(--sp-2) var(--sp-3);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg-elevated);
    }

    .part-char {
      flex: none;
      font-size: 2.2rem;
      font-weight: 600;
      line-height: 1.1;
    }

    .part-body {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .part-title {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: baseline;
    }

    .part-hv {
      color: var(--accent);
      font-weight: 700;
    }

    .part-readings {
      display: flex;
      flex-wrap: wrap;
      gap: 2px var(--sp-3);
    }

    .reading {
      display: inline-flex;
      gap: 6px;
    }

    .part-mnemonic {
      line-height: 1.5;
    }

    .part-link {
      align-self: flex-start;
      font-weight: 600;
    }

    .lookup {
      display: flex;
      flex-wrap: wrap;
      gap: var(--sp-3);
    }

    .lookup a {
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordBreakdown {
  protected readonly dictionary = inject(KanjiDictionary);
  private readonly lang = inject(LanguageStore);
  protected readonly t = this.lang.t.bind(this.lang);

  /** Từ ghép, đúng mặt chữ: 責任, 任せる. */
  readonly word = input.required<string>();
  readonly meaning = input('');
  /** Bài đang mở — chữ học ở chính bài này thì không cần nút dẫn sang. */
  readonly courseId = input('');
  readonly unitId = input('');

  protected readonly parts = computed((): Part[] =>
    [...this.word()].filter(isKanji).map((char) => {
      const entry = this.dictionary.lookup(char);
      const lesson =
        entry?.units.find((u) => !(u.course === this.courseId() && u.unit === this.unitId())) ??
        null;
      // Chữ có thẻ ngay trong bài đang mở thì không dẫn đi đâu cả.
      const here = entry?.units.some((u) => u.course === this.courseId() && u.unit === this.unitId());
      return { char, entry, lesson: here ? null : lesson };
    }),
  );

  /** Âm Hán Việt cả từ (TRÁCH NHIỆM) — chỉ khi chữ nào cũng có âm. */
  protected readonly wordHanViet = computed(() => {
    const parts = this.parts();
    if (parts.length === 0 || parts.some((p) => !p.entry?.hanViet)) return '';
    return parts.map((p) => p.entry!.hanViet).join(' ');
  });

  protected readonly maziiUrl = computed(
    () => `https://mazii.net/vi-VN/search/word/javi/${encodeURIComponent(this.word())}`,
  );
  protected readonly jishoUrl = computed(
    () => `https://jisho.org/search/${encodeURIComponent(this.word())}`,
  );

  constructor() {
    void this.dictionary.load();
  }

  /** Nghĩa ngắn của một chữ cho dòng ghép: nghĩa đầu tiên trước dấu "/". */
  protected shortMeaning(part: Part): string {
    return (part.entry?.meaning ?? '').split('/')[0].trim();
  }

  protected lessonLabel(lesson: KanjiDictUnit): string {
    return lesson.course === this.courseId() ? lesson.name : `${lesson.courseName} · ${lesson.name}`;
  }
}
