import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  CourseDef,
  CourseLevel,
  LEVELS,
  coursesOfLevel,
  courseEntryLink,
  modulesOf,
} from '../../core/course/course.config';
import { LanguageStore } from '../../core/i18n/language-store';
import type { MessageKey } from '../../core/i18n/messages';
import { T } from '../../core/i18n/t';
import { readJson } from '../../core/services/local-storage';
import { storageKeyOf } from '../../core/services/progress-store';
import { TodayPanel } from './today-panel/today-panel';

/**
 * Trang gốc — các học phần của Riki Nihongo, chia theo cấp độ N3 / N4 / N5.
 *
 * Trang gốc là chỗ CHỌN học phần chứ không mở thẳng vào N3 JUNBI: website có nhiều học
 * phần ở ba cấp, mở ra mà chỉ thấy một khoá thì người học không biết còn những gì.
 *
 * Trên các thẻ học phần là khối "Hôm nay" (TodayPanel): chuỗi ngày học tính chung cho
 * mọi học phần, nên chỗ của nó là trang đứng trên mọi học phần.
 *
 * Học phần "Sắp có" vẫn là một thẻ, chỉ mờ đi và không bấm được — cùng cách trang
 * N3 JUNBI hiện phần học chưa có bài.
 */
/** Tên và mô tả của từng cấp độ — khoá viết sẵn để kiểm tra kiểu và verify-i18n thấy được. */
const LEVEL_KEYS: Record<CourseLevel, { name: MessageKey; desc: MessageKey }> = {
  N3: { name: 'level.N3', desc: 'level.N3.desc' },
  N4: { name: 'level.N4', desc: 'level.N4.desc' },
  N5: { name: 'level.N5', desc: 'level.N5.desc' },
};

@Component({
  selector: 'app-course-list',
  imports: [RouterLink, T, TodayPanel],
  templateUrl: './course-list.html',
  styleUrl: './course-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseList {
  private readonly lang = inject(LanguageStore);

  protected readonly t = this.lang.t.bind(this.lang);

  /** Mỗi cấp độ một nhóm, bỏ cấp chưa có học phần nào. */
  protected readonly groups = LEVELS.map((level) => ({
    level,
    nameKey: LEVEL_KEYS[level].name,
    descKey: LEVEL_KEYS[level].desc,
    courses: coursesOfLevel(level),
    active: coursesOfLevel(level).filter((course) => course.status === 'active'),
    soon: coursesOfLevel(level).filter((course) => course.status !== 'active'),
  })).filter((group) => group.courses.length > 0);

  /**
   * Số bài đã luyện của từng học phần, đọc thẳng từ khoá tiến độ trong localStorage —
   * trang gốc không có ProgressStore của từng học phần (store gắn theo route học phần).
   * Thay cho nhãn "Đã mở" trước đây: học phần nào cũng mở, còn đã học tới đâu thì mới
   * là điều người học muốn biết khi chọn.
   */
  protected readonly studied = new Map(
    this.groups.flatMap((group) => group.courses).map((course) => [
      course.id,
      Object.keys(readJson<Record<string, unknown>>(storageKeyOf(course), {}) ?? {}).length,
    ]),
  );

  protected readonly modulesOf = modulesOf;

  /**
   * Tiêu đề và phụ đề của thẻ. Tên bài Riki dài ("Bài 26 : Cách hình thành và sử dụng
   * んです") thì tách: tên ngắn làm tiêu đề, phần sau dấu ":" làm phụ đề. Học phần không
   * có tên ngắn, hoặc tên ngắn không phải phần đầu của tên đầy đủ, thì giữ tên đầy đủ.
   */
  protected namesOf(course: CourseDef): { title: string; subtitle: string } {
    const name = this.t(course.nameKey);
    if (!course.shortKey) return { title: name, subtitle: '' };
    const short = this.t(course.shortKey);
    if (short === name || !name.startsWith(short)) return { title: name, subtitle: '' };
    return { title: short, subtitle: name.slice(short.length).replace(/^\s*[:：]\s*/, '').trim() };
  }

  /** Học phần chỉ có một phần học thì vào thẳng phần đó (xem courseEntryLink). */
  protected linkOf(course: CourseDef): string[] {
    return courseEntryLink(course);
  }

}
