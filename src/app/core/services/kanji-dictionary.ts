import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Một bài có thẻ của chữ — để bấm sang học đúng thẻ đó. */
export interface KanjiDictUnit {
  course: string;
  courseName: string;
  unit: string;
  name: string;
}

/** Một chữ trong từ điển dùng chung (`content/kanji-dict.json`, sinh lúc build). */
export interface KanjiDictEntry {
  hanViet: string;
  meaning: string;
  mnemonic: string;
  onyomi: string[];
  kunyomi: string[];
  units: KanjiDictUnit[];
}

const HAN = /\p{Script=Han}/u;

/** Chữ này có phải chữ Hán không (kana, chữ số, dấu câu thì không). */
export function isKanji(char: string): boolean {
  return HAN.test(char);
}

/**
 * Từ điển chữ Hán của cả trang: tách một từ ghép (責任) thành từng chữ (責 + 任) để xem
 * âm Hán Việt, nghĩa và cách nhớ của mỗi chữ.
 *
 * Một file cho mọi học phần, tải lần đầu có người bấm vào một từ rồi giữ lại: trang bài
 * kanji mở ra không phải tải thêm gì, và chữ học ở N3 JUNBI vẫn tra được từ trang BTVN.
 */
@Injectable({ providedIn: 'root' })
export class KanjiDictionary {
  private readonly http = inject(HttpClient);
  private readonly chars = signal<ReadonlyMap<string, KanjiDictEntry> | null>(null);
  private request: Promise<void> | null = null;

  /** Đã tải xong chưa (tải hỏng cũng tính là xong, với từ điển rỗng). */
  readonly ready = () => this.chars() !== null;

  load(): Promise<void> {
    this.request ??= this.fetch();
    return this.request;
  }

  lookup(char: string): KanjiDictEntry | null {
    return this.chars()?.get(char) ?? null;
  }

  private async fetch(): Promise<void> {
    try {
      const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : '/';
      const file = await firstValueFrom(
        this.http.get<unknown>(new URL('content/kanji-dict.json', base).href),
      );
      this.chars.set(sanitize(file));
    } catch {
      // Không tải được thì vẫn tách được chữ, chỉ thiếu âm và nghĩa: báo "chưa có" từng chữ.
      this.chars.set(new Map());
    }
  }
}

function text(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

function texts(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.map(text).filter(Boolean) : [];
}

/** Bảo vệ trước file hỏng hay do phiên bản cũ sinh ra. */
function sanitize(raw: unknown): Map<string, KanjiDictEntry> {
  const result = new Map<string, KanjiDictEntry>();
  const chars = (raw as { chars?: unknown } | null)?.chars;
  if (!chars || typeof chars !== 'object') return result;

  for (const [char, value] of Object.entries(chars as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const item = value as Record<string, unknown>;
    result.set(char, {
      hanViet: text(item['hanViet']),
      meaning: text(item['meaning']),
      mnemonic: text(item['mnemonic']),
      onyomi: texts(item['onyomi']),
      kunyomi: texts(item['kunyomi']),
      units: Array.isArray(item['units'])
        ? item['units'].flatMap((unit): KanjiDictUnit[] => {
            const u = unit as Record<string, unknown> | null;
            const course = text(u?.['course']);
            const id = text(u?.['unit']);
            if (!course || !id) return [];
            return [{ course, courseName: text(u?.['courseName']), unit: id, name: text(u?.['name']) }];
          })
        : [],
    });
  }
  return result;
}
