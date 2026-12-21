/**
 * Toàn bộ chữ hiển thị của ứng dụng, hai ngôn ngữ đặt cạnh nhau để dễ soát.
 *
 * Quy ước:
 *  - Khoá đặt theo màn hình: `home.*`, `unit.*`, `practice.*`, `result.*`, `test.*`.
 *  - Khoá của bảy phần học đặt theo id module: `module.vocabulary.label`, …
 *    (xem `core/course/course.config.ts`).
 *  - Chỗ cần chèn giá trị dùng `{ten}`, ví dụ `Câu {current}/{total}`. Tên tham số
 *    phải GIỐNG NHAU ở cả hai ngôn ngữ — scripts/verify-i18n.mjs kiểm tra điều đó.
 *  - Vài khoá có vi và ja giống hệt nhau (N3, JUNBI…) là cố ý: đó là tên riêng,
 *    giữ nguyên ở cả hai ngôn ngữ.
 *
 * KHÔNG dịch nội dung bài học (nghĩa tiếng Việt của từ vựng) — đó là dữ liệu học,
 * không phải giao diện.
 */

export const LANGUAGES = ['vi', 'ja'] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_NAME: Record<Language, string> = {
  vi: 'Tiếng Việt',
  ja: '日本語',
};

/** Nhãn ngắn hiện trên nút chuyển ngôn ngữ. */
export const LANGUAGE_SHORT: Record<Language, string> = {
  vi: 'VI',
  ja: '日本',
};

type Entry = { vi: string; ja: string };

export const MESSAGES = {
  // ── Chung ──────────────────────────────────────────────────────────────
  'common.retry': { vi: 'Thử lại', ja: '再試行' },
  // Dẫn về trang của học phần (/n3-junbi), không phải trang gốc chọn học phần.
  'common.backHome': { vi: '← Về trang học phần', ja: '← コースのトップへ' },
  'common.backToList': { vi: '← Về danh sách', ja: '← 一覧へ' },
  'common.all': { vi: 'Tất cả', ja: 'すべて' },
  'common.loading': { vi: 'Đang tải…', ja: '読み込み中…' },

  // ── Vỏ ứng dụng ────────────────────────────────────────────────────────
  'app.name': { vi: 'Riki Nihongo', ja: 'Riki Nihongo' },
  // Không kèm tên học phần: tiêu đề tab là "<trang> · <app.title>", mà trang có thể
  // thuộc bất kỳ học phần nào.
  'app.title': { vi: 'Riki Nihongo', ja: 'Riki Nihongo' },
  'app.nav': { vi: 'Điều hướng chính', ja: 'メインナビゲーション' },
  'app.breadcrumb': { vi: 'Bạn đang ở', ja: '現在の場所' },
  'app.language.switch': { vi: 'Chuyển sang {name}', ja: '{name}に切り替える' },
  'app.skipToContent': { vi: 'Tới nội dung chính', ja: 'メインコンテンツへ' },
  'app.backToTop': { vi: 'Lên đầu trang', ja: 'ページの先頭へ' },
  'app.navigating': { vi: 'Đang mở trang…', ja: 'ページを読み込み中…' },

  // ── Giao diện: sáng / tối / đèn đêm ────────────────────────────────────
  'theme.system': { vi: 'Tự động', ja: '自動' },
  'theme.light': { vi: 'Sáng', ja: 'ライト' },
  'theme.dark': { vi: 'Tối', ja: 'ダーク' },
  'theme.night': { vi: 'Đèn đêm', ja: 'ナイトライト' },
  'theme.title': {
    vi: 'Giao diện: {current} — bấm để chuyển sang {next}',
    ja: 'テーマ: {current} — クリックで{next}に切り替え',
  },
  'sound.turnOff': { vi: 'Tắt tiếng báo đúng/sai', ja: '正誤音をオフにする' },
  'sound.turnOn': { vi: 'Bật tiếng báo đúng/sai', ja: '正誤音をオンにする' },

  // ── Khoá học ───────────────────────────────────────────────────────────
  'course.label': { vi: 'Học phần', ja: 'コース' },
  'course.switch': { vi: 'Chọn học phần', ja: 'コースを選ぶ' },
  'course.current': { vi: 'Đang học', ja: '受講中' },
  'course.soon': { vi: 'Sắp có', ja: '準備中' },
  'course.count': { vi: '{count} học phần', ja: '{count}コース' },
  // Nhãn trên thẻ ở trang gốc. Không dùng "Đang học": có hai học phần mở thì cả hai thẻ
  // cùng ghi "Đang học", đọc như đang học hai khoá một lúc.
  // Tên học phần là tên riêng của Riki nên giữ nguyên ở cả hai ngôn ngữ.
  'course.n3-junbi.name': { vi: 'N3 JUNBI', ja: 'N3 JUNBI' },
  'course.btvn-co-ban.name': { vi: 'BTVN CƠ BẢN (MỚI)', ja: 'BTVN CƠ BẢN (MỚI)' },
  'course.btvn-n4-chuyen-sau.name': { vi: 'BTVN N4 CHUYÊN SÂU', ja: 'BTVN N4 CHUYÊN SÂU' },
  'course.n3-taisaku.name': { vi: 'N3 TAISAKU', ja: 'N3 TAISAKU' },
  'course.n3-luyen-de.name': { vi: 'N3 LUYỆN ĐỀ', ja: 'N3 LUYỆN ĐỀ' },
  'course.n3-junbi.desc': {
    vi: 'Chuẩn bị N3: kiểm tra nhập môn, từ vựng, kanji, ngữ pháp, đọc hiểu, nghe hiểu và ngữ pháp Mimikara Oboeru.',
    ja: 'N3準備：入門テスト、語彙、漢字、文法、読解、聴解、耳から覚える文法。',
  },
  'course.btvn-co-ban.desc': {
    vi: 'Bài tập về nhà N3 cơ bản: từ vựng theo từng bài tập 10 từ, kanji theo bài kèm cách đọc, nghĩa và ví dụ, và đề ngữ pháp theo bài.',
    ja: 'N3基礎の宿題：1回10語ずつの語彙、課ごとの漢字（読み方・意味・例つき）、課ごとの文法問題。',
  },
  'course.btvn-n4-chuyen-sau.desc': {
    vi: 'Bài tập về nhà N4 chuyên sâu: mỗi bài là một đề — chọn câu cùng nghĩa và chọn câu dùng đúng từ, kèm bản dịch và lời giải từng lựa chọn.',
    ja: 'N4深掘りの宿題：1課につき1セットの問題（言い換え・用法）。訳と選択肢ごとの解説つき。',
  },
  // ── N4 (chuyển từ riki_n4): kiểm tra nhập môn, rồi mỗi bài học của Riki một học phần;
  //    tên chép đúng tiêu đề bài trên web Riki ──
  'course.n4-kiem-tra-nhap-mon.name': { vi: 'Bài kiểm tra nhập môn N4', ja: 'N4入門テスト' },
  'course.n4-kiem-tra-nhap-mon.short': { vi: 'Kiểm tra nhập môn', ja: '入門テスト' },
  'course.n4-kiem-tra-nhap-mon.desc': {
    vi: 'Đo trình độ trước khi vào học: từ vựng, kanji, ngữ pháp, đọc và nghe. Kết quả chấm theo từng kỹ năng.',
    ja: '受講前の実力診断：語彙・漢字・文法・読解・聴解。技能別に採点されます。',
  },
  'course.n4-bai-26.name': {
    vi: 'Bài 26 : Cách hình thành và sử dụng んです',
    ja: '第26課：「んです」の作り方と使い方',
  },
  'course.n4-bai-26.short': { vi: 'Bài 26', ja: '第26課' },
  'course.n4-bai-26.desc': {
    vi: 'Từ vựng cải thiện, kanji, ngữ pháp cải thiện, đọc hiểu và nghe hiểu của Bài 26.',
    ja: '第26課の語彙強化・漢字・文法強化・読解・聴解。',
  },
  'course.n4-bai-27.name': {
    vi: 'Bài 27 : Thể khả năng của động từ',
    ja: '第27課：動詞の可能形',
  },
  'course.n4-bai-27.short': { vi: 'Bài 27', ja: '第27課' },
  'course.n4-bai-27.desc': {
    vi: 'Từ vựng cải thiện, kanji, ngữ pháp cải thiện, đọc hiểu và nghe hiểu của Bài 27.',
    ja: '第27課の語彙強化・漢字・文法強化・読解・聴解。',
  },
  'course.n4-bai-50.name': {
    vi: 'Bài 50 : Khiêm nhường ngữ',
    ja: '第50課：謙譲語',
  },
  'course.n4-bai-50.short': { vi: 'Bài 50', ja: '第50課' },
  'course.n4-bai-50.desc': {
    vi: 'Từ vựng cải thiện, kanji, ngữ pháp cải thiện, đọc hiểu và nghe hiểu của Bài 50.',
    ja: '第50課の語彙強化・漢字・文法強化・読解・聴解。',
  },
  // ── N5: mỗi bài học một học phần ──
  'course.n5-bai-2.name': { vi: 'Bài 2 : これ・それ・あれ', ja: '第2課：これ・それ・あれ' },
  'course.n5-bai-2.short': { vi: 'Bài 2', ja: '第2課' },
  'course.n5-bai-2.desc': {
    vi: 'Chỉ thị từ これ・それ・あれ, câu hỏi lựa chọn, N1 の N2, この・その・あの; đọc hiểu gọi món và giá tiền.',
    ja: '指示語「これ・それ・あれ」、選択疑問文、「N1のN2」、「この・その・あの」。読解は注文と値段。',
  },
  'course.n5-bai-4.name': { vi: 'Bài 4 : Thời gian', ja: '第4課：時間' },
  'course.n5-bai-4.short': { vi: 'Bài 4', ja: '第4課' },
  'course.n5-bai-4.desc': {
    vi: 'Giờ phút, thứ trong tuần, thì của động từ, に・から・まで: từ vựng, kanji, ngữ pháp kèm luyện tập.',
    ja: '時刻・曜日・動詞の時制・「に・から・まで」：語彙・漢字・文法と練習問題。',
  },
  'course.n5-bai-11.name': { vi: 'Bài 11', ja: '第11課' },
  'course.n5-bai-11.short': { vi: 'Bài 11', ja: '第11課' },
  'course.n5-bai-11.desc': {
    vi: 'Kanji chỉ vị trí 1: 上 下 右 左 中.',
    ja: '位置を表す漢字①：上・下・右・左・中。',
  },
  'course.n5-bai-12.name': { vi: 'Bài 12', ja: '第12課' },
  'course.n5-bai-12.short': { vi: 'Bài 12', ja: '第12課' },
  'course.n5-bai-12.desc': {
    vi: 'Kanji chỉ vị trí 2: 後 前 外 入 出.',
    ja: '位置を表す漢字②：後・前・外・入・出。',
  },
  'course.n5-bai-13.name': { vi: 'Bài 13', ja: '第13課' },
  'course.n5-bai-13.short': { vi: 'Bài 13', ja: '第13課' },
  'course.n5-bai-13.desc': {
    vi: 'Kanji phương hướng 東 西 南 北 方 — đang có bài trắc nghiệm.',
    ja: '方角の漢字「東・西・南・北・方」— 練習問題あり。',
  },
  'course.n5-bai-14.name': { vi: 'Bài 14', ja: '第14課' },
  'course.n5-bai-14.short': { vi: 'Bài 14', ja: '第14課' },
  'course.n5-bai-14.desc': {
    vi: 'Kanji bộ phận cơ thể: 口 目 耳 手 足.',
    ja: '体の部分の漢字：口・目・耳・手・足。',
  },
  'course.n5-bai-25.name': { vi: 'Bài 25 : Cuộc sống 3', ja: '第25課：生活3' },
  'course.n5-bai-25.short': { vi: 'Bài 25', ja: '第25課' },
  'course.n5-bai-25.desc': {
    vi: '(もし)～たら, V1たら V2, (いくら)～ても: từ vựng, kanji, ngữ pháp kèm luyện tập.',
    ja: '「(もし)～たら」「V1たらV2」「(いくら)～ても」：語彙・漢字・文法と練習問題。',
  },
  'course.n5-so-dem.name': { vi: 'Học số đếm tiếng Nhật', ja: '助数詞を学ぼう' },
  'course.n5-so-dem.short': { vi: 'Số đếm', ja: '助数詞' },
  'course.n5-so-dem.desc': {
    vi: 'Chuyên đề số đếm: ～つ, ～枚, ～台, ～人, ～回 — lý thuyết, bảng cách đọc để luyện và bài luyện tập.',
    ja: '助数詞の特集：～つ・～枚・～台・～人・～回 — 解説・読み方の練習表・練習問題。',
  },
  'course.combo-kanji-n5-n4.name': { vi: 'Combo Kanji N5-N4', ja: 'Combo Kanji N5-N4' },
  'course.combo-kanji-n5-n4.short': { vi: 'Kanji N5-N4', ja: '漢字 N5-N4' },
  'course.combo-kanji-n5-n4.desc': {
    vi: 'Kanji sơ cấp N5–N4: thẻ kanji từng bài (âm On/Kun, từ ghép, cách nhớ, câu ví dụ) kèm đề đọc chữ Hán và chọn chữ Hán có lời giải từng lựa chọn.',
    ja: 'N5〜N4の漢字：課ごとの漢字カード（音読み・訓読み・熟語・覚え方・例文）と、選択肢ごとの解説つきの読み方・書き方の問題。',
  },
  // Tên Riki đặt cho các mục của một bài học N4 (xem `moduleLabels`).
  'lesson.vocabulary.label': { vi: 'Từ Vựng Cải Thiện', ja: '語彙強化' },
  'lesson.kanji.label': { vi: 'Kanji - Hiền sensei', ja: '漢字 - Hiền先生' },
  'lesson.grammar.label': { vi: 'Ngữ Pháp Cải Thiện - Tuyển Sensei', ja: '文法強化 - Tuyển先生' },
  'lesson.reading.label': { vi: 'Đọc Hiểu - Mon sensei', ja: '読解 - Mon先生' },
  'lesson.listening.label': { vi: 'Nghe Hiểu - Lệ sensei', ja: '聴解 - Lệ先生' },
  // Các cấp độ trên trang chọn học phần, thanh bên và bộ chọn học phần.
  'level.N3': { vi: 'N3', ja: 'N3' },
  'level.N4': { vi: 'N4', ja: 'N4' },
  'level.N5': { vi: 'N5', ja: 'N5' },
  'level.N3.desc': { vi: 'Trung cấp — lộ trình N3 của Riki', ja: '中級 — RikiのN3コース' },
  'level.N4.desc': { vi: 'Sơ trung cấp — bài học N4', ja: '初中級 — N4レッスン' },
  'level.N5.desc': { vi: 'Sơ cấp — nền tảng N5 và kanji cơ bản', ja: '初級 — N5の基礎と基本漢字' },
  'course.soon.desc': { vi: 'Nội dung đang được chuẩn bị.', ja: '教材を準備中です。' },
  'course.list.title': { vi: 'Các học phần của Riki Nihongo', ja: 'Riki Nihongo のコース' },
  'course.list.subtitle': {
    vi: 'Chọn học phần để bắt đầu. Chia theo cấp độ N3, N4, N5. Mỗi học phần là một khoá hoặc một bài học của Riki.',
    ja: 'コースを選んで始めましょう。N3・N4・N5 のレベル別。各コースは Riki の講座またはレッスンです。',
  },
  // ── Khối "Hôm nay" ở trang gốc (features/course-list/today-panel) ──────
  'today.title': { vi: 'Hôm nay học gì?', ja: '今日は何を学ぶ？' },
  'today.hero.start': { vi: 'Chọn một học phần bên dưới để bắt đầu', ja: '下のコースから始めましょう' },
  'today.hero.more': { vi: 'Học thêm', ja: 'もっと学ぶ' },
  'today.continue.title': { vi: 'Học tiếp', ja: '続きから' },
  'today.continue.empty': {
    vi: 'Chưa mở bài nào. Chọn một học phần bên dưới để bắt đầu.',
    ja: 'まだレッスンを開いていません。下のコースから始めましょう。',
  },
  'streak.title': { vi: 'Chuỗi ngày học', ja: '連続学習' },
  'streak.unit': { vi: 'ngày liên tiếp', ja: '日連続' },
  'streak.state.done': { vi: 'Hôm nay đã giữ chuỗi — tuyệt vời! 🎉', ja: '今日の目標達成！🎉' },
  'streak.state.atRisk': {
    vi: 'Còn {count} câu nữa để giữ chuỗi hôm nay',
    ja: '今日あと{count}問で連続記録キープ',
  },
  'streak.state.none': {
    vi: 'Trả lời {count} câu hôm nay để bắt đầu chuỗi',
    ja: '今日{count}問解いて連続記録をスタート',
  },
  'streak.today': { vi: 'Hôm nay', ja: '今日' },
  'streak.todayCount': { vi: 'Hôm nay {answered}/{goal} câu', ja: '今日 {answered}/{goal}問' },
  'streak.best': { vi: 'Kỷ lục: {count} ngày', ja: '最長記録: {count}日' },
  'streak.weekAria': { vi: 'Bảy ngày gần nhất', ja: '直近7日間' },
  'streak.dayMet': { vi: 'đạt mục tiêu', ja: '目標達成' },
  'streak.dayMissed': { vi: 'chưa đạt', ja: '未達成' },
  'streak.dow.0': { vi: 'CN', ja: '日' },
  'streak.dow.1': { vi: 'T2', ja: '月' },
  'streak.dow.2': { vi: 'T3', ja: '火' },
  'streak.dow.3': { vi: 'T4', ja: '水' },
  'streak.dow.4': { vi: 'T5', ja: '木' },
  'streak.dow.5': { vi: 'T6', ja: '金' },
  'streak.dow.6': { vi: 'T7', ja: '土' },
  'streak.goal': { vi: 'Mục tiêu mỗi ngày (câu)', ja: '1日の目標（問）' },
  'streak.how.title': { vi: 'Chuỗi ngày tính thế nào?', ja: '連続記録のしくみ' },
  'streak.how.body': {
    vi: 'Mỗi câu bạn trả lời xong — đúng hay sai, ở bất kỳ học phần nào: luyện từ vựng, kanji, ngữ pháp hay làm đề — đều được đếm (làm đề thì đếm các câu đã chọn đáp án lúc nộp bài). Đủ {goal} câu trong ngày là giữ được chuỗi. Hôm nay chưa học thì chuỗi vẫn còn tới hết ngày; bỏ trọn một ngày thì chuỗi về 0, nhưng kỷ lục vẫn được giữ. Đổi mục tiêu chỉ áp dụng từ hôm nay.',
    ja: '答え終えた問題は、正解・不正解を問わず、どのコースでも（単語・漢字・文法の練習やテスト）数えられます（テストは提出時に解答した問題）。1日{goal}問に達すると連続記録が続きます。今日まだ学習していなくても、その日のうちなら記録は途切れません。丸一日休むと0に戻りますが、最長記録は残ります。目標の変更は今日から適用されます。',
  },
  'streak.chip': {
    vi: 'Chuỗi {count} ngày · hôm nay {answered}/{goal} câu',
    ja: '{count}日連続・今日 {answered}/{goal}問',
  },
  'plan.go.learn': { vi: 'Học tiếp', ja: '続きを学ぶ' },

  'course.list.all': { vi: 'Tất cả học phần', ja: 'すべてのコース' },
  'course.list.back': { vi: '← Tất cả học phần', ja: '← すべてのコース' },

  // ── Bảy phần học ───────────────────────────────────────────────────────
  // Mô tả các phần học KHÔNG ghi cấp độ: cùng một phần học có ở học phần N3, N4 lẫn N5,
  // và cấp độ đã nằm ở tên học phần ngay phía trên. Riêng tên bài kiểm tra nhập môn thì
  // ghi cấp: tên mặc định là của N3 JUNBI, học phần N4 đè bằng `moduleLabels`.
  'module.entrance-test.label': { vi: 'Bài kiểm tra nhập môn N3', ja: 'N3入門テスト' },
  'module.entrance-test.labelN4': { vi: 'Bài kiểm tra nhập môn N4', ja: 'N4入門テスト' },
  'module.entrance-test.short': { vi: 'Kiểm tra', ja: 'テスト' },
  'module.entrance-test.desc': {
    vi: 'Đo trình độ trước khi vào khoá: từ vựng, kanji, ngữ pháp, đọc và nghe.',
    ja: '受講前の実力診断：語彙・漢字・文法・読解・聴解。',
  },
  'module.entrance-test.unit': { vi: '{count} đề', ja: '{count}回分' },

  'module.vocabulary.label': { vi: 'Từ vựng', ja: '語彙' },
  'module.vocabulary.short': { vi: 'Từ vựng', ja: '語彙' },
  'module.vocabulary.desc': {
    vi: 'Từ vựng chia theo bài và loại từ, kèm cách đọc, nghĩa, câu ví dụ và ghi chú cách dùng.',
    ja: '課・品詞別の語彙。読み方・意味・例文・使い方つき。',
  },
  // Đơn vị của phần này là NHÓM TỪ (danh từ, động từ…) chứ không phải bài học:
  // một nhóm gom hết từ cùng loại của cả khoá.
  'module.vocabulary.unit': { vi: '{count} nhóm từ', ja: '{count}グループ' },

  'module.kanji.label': { vi: 'KANJI', ja: '漢字' },
  'module.kanji.short': { vi: 'Kanji', ja: '漢字' },
  'module.kanji.desc': {
    vi: 'Chữ Hán: âm On, âm Kun, âm Hán Việt, số nét và từ ghép thường gặp.',
    ja: '漢字：音読み・訓読み・漢越音・画数・よく出る熟語。',
  },
  'module.kanji.unit': { vi: '{count} bài', ja: '{count}課' },

  'module.grammar.label': { vi: 'Ngữ pháp', ja: '文法' },
  'module.grammar.short': { vi: 'Ngữ pháp', ja: '文法' },
  'module.grammar.desc': {
    vi: 'Mẫu ngữ pháp: công thức, cách dùng và ví dụ cho từng cách dùng.',
    ja: '文法：接続の形・用法・用法ごとの例文。',
  },
  'module.grammar.unit': { vi: '{count} bài', ja: '{count}課' },

  'module.reading.label': { vi: 'Đọc hiểu', ja: '読解' },
  'module.reading.short': { vi: 'Đọc hiểu', ja: '読解' },
  'module.reading.desc': {
    vi: 'Bài đọc theo độ dài tăng dần, kèm câu hỏi và từ vựng của bài.',
    ja: '短文から長文へ。設問と本文語彙つき。',
  },
  'module.reading.unit': { vi: '{count} bài đọc', ja: '{count}本' },

  'module.listening.label': { vi: 'Nghe hiểu', ja: '聴解' },
  'module.listening.short': { vi: 'Nghe hiểu', ja: '聴解' },
  'module.listening.desc': {
    vi: 'Bài nghe kèm câu hỏi, lời thoại hiện ra sau khi đã trả lời.',
    ja: '設問つきの聴解。スクリプトは解答後に表示。',
  },
  'module.listening.unit': { vi: '{count} bài nghe', ja: '{count}本' },

  'module.mimikara.label': { vi: 'Ngữ pháp MIMIKARA OBOERU', ja: '文法 みみから覚える' },
  'module.mimikara.short': { vi: 'Mimikara', ja: 'みみから' },
  'module.mimikara.desc': {
    vi: 'Ngữ pháp theo giáo trình 耳から覚える, học qua mẫu câu và âm thanh.',
    ja: '『耳から覚える』に沿った文法。例文と音声で覚える。',
  },
  'module.mimikara.unit': { vi: '{count} bài', ja: '{count}課' },

  // ── Trang chủ ──────────────────────────────────────────────────────────
  'home.title': { vi: 'Khoá {name}', ja: '{name} コース' },
  'home.subtitle': {
    vi: 'Chọn một phần để bắt đầu. Mỗi phần có danh sách bài riêng và chế độ luyện tập riêng.',
    ja: 'パートを選んで始めましょう。各パートに独自のレッスン一覧と練習モードがあります。',
  },
  'home.moduleCount': { vi: '{count} phần học', ja: '{count}パート' },
  'home.unitCount': { vi: '{count} bài', ja: '{count}課' },
  'home.studiedCount': { vi: 'Đã luyện {count} bài', ja: '{count}課 練習済み' },
  'home.pending': { vi: 'Chưa nạp nội dung', ja: '教材未登録' },
  'home.empty.title': { vi: 'Khoá học chưa có nội dung', ja: 'まだ教材がありません' },
  'home.empty.text': {
    vi: 'Cấu trúc đã dựng xong. Đặt bài học vào thư mục data-source/ rồi chạy npm run generate để nạp nội dung vào trang.',
    ja: '構成は完成しています。data-source/ に教材を置き、npm run generate を実行してください。',
  },

  // ── Danh sách bài của một phần ─────────────────────────────────────────
  'unit.count': { vi: '{count} bài', ja: '{count}課' },
  'unit.itemCount': { vi: '{count} mục', ja: '{count}項目' },
  'unit.search': { vi: 'Tìm bài…', ja: 'レッスンを検索…' },
  'unit.search.aria': { vi: 'Tìm bài trong phần này', ja: 'このパート内でレッスンを検索' },
  'unit.search.clear': { vi: 'Xoá từ khoá', ja: 'キーワードを消す' },
  'unit.noMatch.title': {
    vi: 'Không có bài nào khớp {term}',
    ja: '{term} に一致するレッスンはありません',
  },
  'unit.noMatch.text': {
    vi: 'Thử một từ khoá ngắn hơn, hoặc xoá từ khoá để xem lại toàn bộ.',
    ja: 'キーワードを短くするか、消して全件を表示してください。',
  },
  'unit.noMatch.reset': { vi: 'Xoá bộ lọc', ja: 'フィルターを消す' },
  'unit.empty.title': { vi: 'Phần này chưa có bài nào', ja: 'このパートにはまだレッスンがありません' },
  'unit.empty.text': {
    vi: 'Thêm thư mục bài vào data-source/{folder}/ rồi chạy npm run generate.',
    ja: 'data-source/{folder}/ にレッスンを追加して npm run generate を実行してください。',
  },
  'unit.notFound': { vi: 'Không tìm thấy bài học', ja: 'レッスンが見つかりません' },
  'unit.pending': { vi: 'Chưa có nội dung', ja: '教材未登録' },
  'unit.pendingCount': { vi: '{count} bài đang chờ nội dung', ja: '{count}課は教材待ち' },
  'progress.attempts': { vi: 'Luyện {count} lần', ja: '{count}回練習' },
  'progress.never': { vi: 'Chưa luyện', ja: '未練習' },
  // Nhãn trên thẻ của bài mở gần nhất (RecentStore).
  'progress.current': { vi: 'Đang học', ja: '学習中' },
  // Bài trước / bài sau ở cuối trang chi tiết (features/shared/unit-pager).
  'pager.aria': { vi: 'Bài kề', ja: '前後のレッスン' },
  'pager.prev': { vi: 'Bài trước', ja: '前のレッスン' },
  'pager.next': { vi: 'Bài sau', ja: '次のレッスン' },
  'stats.title': { vi: 'Thống kê luyện tập', ja: '練習の記録' },
  'stats.subtitle': {
    vi: 'Mỗi bài, mỗi cụm từ và mỗi BTVN đã luyện bao nhiêu lần — để biết chỗ nào luyện nhiều, chỗ nào chưa luyện. Số liệu lưu trong trình duyệt này.',
    ja: '各課・各グループ・各宿題の練習回数。よく練習した所とまだの所がわかります。記録はこのブラウザに保存されます。',
  },
  'stats.open': { vi: 'Thống kê luyện tập', ja: '練習の記録' },
  'stats.done': { vi: 'Đã luyện {done}/{total}', ja: '練習済み {done}/{total}' },
  'stats.never': { vi: '{count} chưa luyện', ja: '未練習 {count}' },
  'stats.totalAttempts': { vi: 'Tổng {count} lượt luyện', ja: '合計{count}回' },
  'stats.filter': { vi: 'Lọc', ja: '絞り込み' },
  'stats.filter.all': { vi: 'Tất cả', ja: 'すべて' },
  'stats.filter.never': { vi: 'Chưa luyện', ja: '未練習' },
  'stats.filter.done': { vi: 'Đã luyện', ja: '練習済み' },
  'stats.sort': { vi: 'Sắp xếp', ja: '並べ替え' },
  'stats.sort.order': { vi: 'Theo thứ tự bài', ja: '課の順' },
  'stats.sort.most': { vi: 'Luyện nhiều nhất', ja: '多い順' },
  'stats.sort.least': { vi: 'Luyện ít nhất', ja: '少ない順' },
  'stats.col.unit': { vi: 'Bài', ja: '課' },
  'stats.col.attempts': { vi: 'Số lần', ja: '回数' },
  'stats.col.best': { vi: 'Tốt nhất', ja: '最高' },
  'stats.col.last': { vi: 'Lần gần nhất', ja: '最終練習日' },
  'stats.empty': { vi: 'Không có mục nào khớp bộ lọc.', ja: '該当する項目はありません。' },
  'route.stats': { vi: 'Thống kê luyện tập', ja: '練習の記録' },
  'route.progress': { vi: 'Tiến độ', ja: '進捗' },

  // ── Trang Tiến độ: tổng quan mọi học phần (features/overview) ──────────
  'overview.open': { vi: 'Xem tiến độ →', ja: '進捗を見る →' },
  'overview.title': { vi: 'Tiến độ học tập', ja: '学習の進捗' },
  'overview.subtitle': {
    vi: 'Nhìn chung mọi học phần: đã luyện được bao nhiêu bài, học đều tới đâu, chỗ nào còn yếu.',
    ja: 'すべてのコースの全体像：練習したレッスン数、学習のペース、弱いところ。',
  },
  'overview.total.title': { vi: 'Tổng quan', ja: '全体' },
  'overview.total.ringUnit': { vi: 'bài đã luyện', ja: '練習済み' },
  'overview.total.ringAria': {
    vi: 'Đã luyện {percent}% số bài có nội dung',
    ja: '教材のあるレッスンの{percent}%を練習済み',
  },
  'overview.tile.practised': { vi: 'Bài đã luyện', ja: '練習したレッスン' },
  'overview.tile.solid': { vi: 'Bài đạt từ 80%', ja: '80%以上のレッスン' },
  'overview.tile.attempts': { vi: 'Lượt luyện', ja: '練習回数' },
  'overview.tile.average': { vi: 'Điểm tốt nhất trung bình', ja: '最高スコアの平均' },
  'overview.chart.title': { vi: '30 ngày gần nhất', ja: '直近30日' },
  'overview.chart.streak': {
    vi: 'Chuỗi {count} ngày · kỷ lục {best}',
    ja: '{count}日連続・最長{best}日',
  },
  'overview.chart.aria': {
    vi: 'Số câu đã làm mỗi ngày trong 30 ngày gần nhất',
    ja: '直近30日間の1日あたりの解答数',
  },
  'overview.chart.goal': { vi: 'mục tiêu {goal}', ja: '目標 {goal}' },
  'overview.chart.none': { vi: 'không học', ja: '学習なし' },
  'overview.chart.tip': { vi: '{answered} câu · đúng {accuracy}%', ja: '{answered}問・正答率{accuracy}%' },
  'overview.chart.tipMet': {
    vi: '{answered} câu · đúng {accuracy}% · đạt mục tiêu',
    ja: '{answered}問・正答率{accuracy}%・目標達成',
  },
  'overview.month.week': { vi: 'Câu trong 7 ngày', ja: '7日間の解答数' },
  'overview.month.answered': { vi: 'Câu trong 30 ngày', ja: '30日間の解答数' },
  'overview.month.accuracy': { vi: 'Tỉ lệ đúng 30 ngày', ja: '30日間の正答率' },
  'overview.month.days': { vi: 'Ngày có học', ja: '学習した日' },
  'overview.courses.title': { vi: 'Theo học phần', ja: 'コース別' },
  'overview.course.summary': {
    vi: 'Đã luyện {practised}/{ready} bài · {attempts} lượt luyện',
    ja: '{ready}レッスン中{practised}練習済み・{attempts}回',
  },
  'overview.module.average': { vi: 'TB {percent}%', ja: '平均{percent}%' },
  'overview.module.averageTitle': {
    vi: 'Trung bình kết quả tốt nhất của các bài đã luyện',
    ja: '練習したレッスンの最高スコアの平均',
  },
  'overview.weak.title': { vi: 'Nên luyện lại', ja: 'もう一度練習したいレッスン' },
  'overview.weak.hint': {
    vi: 'Các bài đã luyện mà kết quả tốt nhất còn dưới 70%, thấp nhất trước.',
    ja: '最高スコアが70%未満のレッスン（低い順）。',
  },
  'overview.weak.none': {
    vi: 'Mọi bài đã luyện đều đạt từ 70% trở lên. Tốt lắm!',
    ja: '練習したレッスンはすべて70%以上です。すばらしい！',
  },
  'overview.weak.empty': {
    vi: 'Chưa luyện bài nào. Luyện xong một bài là số liệu hiện ra ở đây.',
    ja: 'まだ練習していません。練習するとここに表示されます。',
  },
  'unit.progress': { vi: 'Kết quả tốt nhất: {percent}%', ja: '最高スコア：{percent}%' },
  // BTVN là bài CON của một bài (một cụm từ vựng, một bài kanji), nên nút quay lại của
  // nó là bài mẹ chứ không phải danh sách bài.
  'unit.backToParent': { vi: '← Về bài học', ja: '← 課に戻る' },
  'unit.homework': { vi: 'Bài tập về nhà', ja: '宿題' },

  // ── Danh sách từ trong một bài ─────────────────────────────────────────
  'vocab.search': { vi: 'Tìm từ, cách đọc hoặc nghĩa…', ja: '単語・読み方・意味で検索…' },
  'vocab.search.aria': { vi: 'Tìm từ trong bài này', ja: 'この課の単語を検索' },
  'vocab.shown': { vi: 'Hiện {shown}/{total} từ', ja: '{total}語中{shown}語' },
  'vocab.group': { vi: 'Cụm {name}', ja: 'グループ {name}' },
  // Cùng tên với bảng "Tóm tắt ngữ pháp" của Mimikara: hai bảng làm cùng một việc.
  'vocab.overview': { vi: 'Tóm tắt bài', ja: '課のまとめ' },
  'vocab.overview.hint': {
    vi: 'Bấm một cụm để xem và luyện riêng các từ của cụm đó.',
    ja: 'グループを押すと、その単語だけを表示・練習できます。',
  },
  'vocab.noMatch': {
    vi: 'Không có từ nào khớp {term}',
    ja: '{term} に一致する単語はありません',
  },
  // Đang gõ tìm thì kết quả lấy trên CẢ BÀI chứ không trong cụm đang xem — nói rõ ra.
  'vocab.searchAll': { vi: 'Tìm trong cả bài: {shown} từ', ja: '課全体から {shown}語' },
  'vocab.group.pick': { vi: 'Cụm đang xem', ja: '表示中のグループ' },
  'vocab.group.prev': { vi: 'Cụm trước', ja: '前のグループ' },
  'vocab.group.next': { vi: 'Cụm sau', ja: '次のグループ' },
  'vocab.group.continue': { vi: 'Học tiếp cụm {name}', ja: '次のグループ {name} へ' },
  'vocab.col.number': { vi: 'Số thứ tự', ja: '番号' },
  'vocab.col.hanViet': { vi: 'Hán Việt', ja: '漢越音' },
  'vocab.col.japanese': { vi: 'Từ', ja: '語' },
  'vocab.col.reading': { vi: 'Cách đọc', ja: '読み方' },
  'vocab.col.meaning': { vi: 'Nghĩa', ja: '意味' },
  'vocab.col.example': { vi: 'Ví dụ', ja: '例文' },
  // Tự kiểm tra trên bảng từ (VocabularyDetail.cover): che một phía rồi bấm để lật.
  'vocab.cover.label': { vi: 'Tự kiểm tra', ja: 'セルフチェック' },
  'vocab.cover.none': { vi: 'Hiện hết', ja: 'すべて表示' },
  'vocab.cover.meaning': { vi: 'Che nghĩa', ja: '意味を隠す' },
  'vocab.cover.japanese': { vi: 'Che tiếng Nhật', ja: '日本語を隠す' },
  'vocab.cover.progress': { vi: 'Đã lật {shown}/{total}', ja: '{total}語中{shown}語めくった' },
  'vocab.cover.again': { vi: 'Che lại từ đầu', ja: 'もう一度隠す' },
  'vocab.cover.hint': {
    vi: 'Nhớ lại trong đầu trước, rồi bấm vào hàng để xem đáp án. Âm Hán Việt vẫn hiện làm gợi ý.',
    ja: 'まず思い出してから、行を押して答えを確認しましょう。漢越音はヒントとして表示されたままです。',
  },
  'vocab.cover.reveal': { vi: 'Lật để xem đáp án', ja: 'めくって答えを見る' },

  // ── Kanji ──────────────────────────────────────────────────────────────
  'kanji.hanViet': { vi: 'Âm Hán Việt', ja: '漢越音' },
  'kanji.onyomi': { vi: 'Âm On', ja: '音読み' },
  'kanji.kunyomi': { vi: 'Âm Kun', ja: '訓読み' },
  'kanji.strokes': { vi: '{count} nét', ja: '{count}画' },
  'kanji.words': { vi: 'Từ ghép', ja: '熟語' },
  'composition.title': { vi: 'Cấu tạo chữ', ja: '漢字の成り立ち' },
  'composition.hint': { vi: 'Bấm để xem chữ này ghép từ những bộ phận nào', ja: 'タップして部品を見る' },
  'composition.single': {
    vi: 'Chữ đơn, không tách thành bộ phận nhỏ hơn.',
    ja: 'これ以上分けられない単体の漢字です。',
  },
  'composition.unknown': { vi: 'Chưa có dữ liệu cấu tạo cho chữ này.', ja: 'この漢字の部品データはまだありません。' },
  'composition.credit': { vi: 'Dữ liệu cấu tạo: KanjiVG (CC BY-SA 3.0)', ja: '部品データ：KanjiVG（CC BY-SA 3.0）' },
  'breakdown.hint': { vi: 'Bấm để xem từ này ghép bởi những chữ nào', ja: 'タップして漢字ごとに分解' },
  'breakdown.loading': { vi: 'Đang tải…', ja: '読み込み中…' },
  'breakdown.unknown': { vi: 'Chữ này chưa có trong giáo trình.', ja: 'この漢字はまだ教材にありません。' },
  'breakdown.learnIn': { vi: 'Học chữ này ở {lesson}', ja: '{lesson}で学ぶ' },
  'breakdown.lookup': { vi: 'Tra thêm:', ja: '辞書で調べる：' },
  'kanji.mnemonic': { vi: 'Cách nhớ', ja: '覚え方' },
  'kanji.examples': { vi: 'Ví dụ', ja: '例文' },

  // ── Ngữ pháp (dùng chung cho cả Mimikara) ──────────────────────────────
  // "Ý nghĩa" / "Cấu trúc": đúng hai nhãn trên slide bài giảng của Riki.
  'grammar.structure': { vi: 'Cấu trúc', ja: '接続' },
  'grammar.notes': { vi: 'Lưu ý', ja: '注意' },
  // Đề con của bài: các 問題 "Luyện tập" in trong PDF và BTVN dán từ web Riki.
  'grammar.exercises': { vi: 'Bài tập của bài', ja: '練習問題・宿題' },
  // Bảng tóm tắt đầu bài — "Tóm tắt 30 giây" như minano_nihongo: đọc bảng này trước.
  'grammar.overview': { vi: 'Tóm tắt 30 giây', ja: '30秒まとめ' },
  'grammar.quick.desc': {
    vi: 'Đọc bảng này trước: mỗi mẫu một công thức và một câu ví dụ. Chỗ nào chưa hiểu thì bấm vào mẫu để xem giải thích đầy đủ.',
    ja: 'まずこの表を読みましょう。文型ごとに接続と例文が一つずつあります。分からないところは文型を押すと詳しい解説へ移動します。',
  },
  'grammar.quick.open': { vi: 'Xem chi tiết ↓', ja: '詳しく ↓' },
  'grammar.quick.warn': { vi: 'Dễ sai', ja: '注意' },
  'grammar.legend.title': { vi: 'Cách đọc màu', ja: '色の見方' },
  'grammar.legend.noun': { vi: 'N danh từ', ja: 'N 名詞' },
  'grammar.legend.verb': { vi: 'V động từ', ja: 'V 動詞' },
  'grammar.legend.adj': { vi: 'A tính từ', ja: 'A 形容詞' },
  'grammar.legend.jp': {
    vi: 'Chữ xanh đậm: phần của mẫu cần nhớ — cũng là phần tô trong câu ví dụ',
    ja: '緑の太字：覚えるべき文型の部分（例文でも同じ色で表示）',
  },
  'grammar.legend.toggle': { vi: 'Tô mẫu trong câu ví dụ', ja: '例文の文型を色付け' },
  'grammar.reading.toggle': { vi: 'Cách đọc câu ví dụ', ja: '例文の読み方' },
  'grammar.reading.hint': {
    vi: 'Hiện cách đọc bằng kana dưới mỗi câu ví dụ. Tắt đi để tự đọc chữ Hán.',
    ja: '例文の下にかなの読み方を表示します。オフにすると漢字を自分で読む練習になります。',
  },
  'grammar.contents': { vi: 'Mục lục', ja: '目次' },
  'grammar.check.title': { vi: 'Kiểm tra nhanh', ja: 'ミニテスト' },
  'grammar.check.desc': { vi: 'Chọn phần còn thiếu cho đúng mẫu vừa học.', ja: '空欄に入る文型を選びましょう。' },
  'grammar.check.question': { vi: 'Câu {n}/{total}', ja: '{n}/{total}問' },
  'grammar.check.right': { vi: 'Đúng rồi!', ja: '正解！' },
  'grammar.check.wrong': { vi: 'Chưa đúng — đáp án là: {answer}', ja: '不正解 — 正解：{answer}' },
  'grammar.check.next': { vi: 'Câu tiếp →', ja: '次へ →' },
  'grammar.check.again': { vi: 'Làm lại', ja: 'もう一度' },
  'grammar.check.score': { vi: 'Đúng {right}/{total} câu', ja: '{total}問中 {right}問正解' },

  // ── Đọc hiểu ───────────────────────────────────────────────────────────
  'reading.passage': { vi: 'Bài đọc', ja: '本文' },
  'reading.questions': { vi: 'Câu hỏi', ja: '設問' },
  'reading.vocabulary': { vi: 'Từ vựng trong bài', ja: '本文語彙' },
  'reading.showTranslation': { vi: 'Hiện bản dịch', ja: '翻訳を表示' },
  'reading.hideTranslation': { vi: 'Ẩn bản dịch', ja: '翻訳を隠す' },

  // ── Nghe hiểu ──────────────────────────────────────────────────────────
  'listening.script': { vi: 'Lời thoại', ja: 'スクリプト' },
  'listening.showScript': { vi: 'Hiện lời thoại', ja: 'スクリプトを表示' },
  'listening.hideScript': { vi: 'Ẩn lời thoại', ja: 'スクリプトを隠す' },
  'listening.noAudio': {
    vi: 'Bài này chưa có file âm thanh.',
    ja: 'この課には音声ファイルがまだありません。',
  },

  // ── Bài kiểm tra nhập môn ──────────────────────────────────────────────
  'test.subtitle': {
    vi: 'Làm một lượt để biết mình đang ở đâu trước khi vào khoá. Kết quả chấm theo từng kỹ năng.',
    ja: '受講前に一度解いて現在地を確認しましょう。技能別に採点されます。',
  },
  'test.questionCount': { vi: '{count} câu', ja: '{count}問' },
  'test.start': { vi: 'Bắt đầu làm bài', ja: 'テストを始める' },
  // Bài dạng đề nằm trong phần lý thuyết: khung bắt đầu thay cho khung thiết lập luyện tập.
  'test.run': { vi: 'Làm đề', ja: '問題を解く' },
  'test.writeLabel': { vi: 'Tự viết (không tính điểm)', ja: '自分で書く（採点なし）' },
  'test.writePlaceholder': {
    vi: 'Gõ lại câu tiếng Nhật để luyện chữ Hán, hoặc tự dịch sang tiếng Việt',
    ja: '日本語で書き写すか、ベトナム語に訳してみましょう',
  },
  'test.compare': { vi: 'So với bản gốc', ja: '原文と比べる' },
  'test.compareAgain': { vi: 'Sửa lại', ja: '書き直す' },
  'test.matched': { vi: 'Khớp với bản gốc', ja: '原文と一致' },
  'test.notMatched': {
    vi: 'Chưa khớp — chỗ tô đậm là chữ còn thiếu hoặc viết khác.',
    ja: '不一致 — 印の文字が不足または相違しています。',
  },
  'test.original': { vi: 'Bản gốc', ja: '原文' },
  'test.referenceTranslation': { vi: 'Bản dịch tham khảo', ja: '参考訳' },
  // Cùng tên với bảng tóm tắt của bài từ vựng: hai bảng làm cùng một việc.
  'test.summary': { vi: 'Tóm tắt bài', ja: '課のまとめ' },
  'test.unitHint': {
    vi: 'Làm hết cả đề rồi nộp một lượt, không chấm từng câu. Mỗi câu có bản dịch ẩn và ô ghi chú riêng, tự lưu lại.',
    ja: '最後まで解いてから提出します（1問ずつは採点しません）。各問に非表示の訳と、自動保存される自分のメモ欄があります。',
  },
  'test.empty.title': { vi: 'Chưa có đề kiểm tra', ja: 'テストがまだありません' },
  'test.empty.text': {
    vi: 'Đặt đề vào data-source/<học phần>/entrance-test/ rồi chạy npm run generate.',
    ja: 'data-source/<コース>/entrance-test/ に問題を置き、npm run generate を実行してください。',
  },
  'test.submit': { vi: 'NỘP BÀI', ja: '提出する' },
  'test.sectionProgress': { vi: 'Hoàn thành: {done}/{total}', ja: '完了：{done}/{total}' },
  'test.wholeProgress': { vi: 'Cả đề: {done}/{total}', ja: '全体：{done}/{total}' },
  'test.status.doing': { vi: 'Đang làm', ja: '解答中' },
  'test.status.done': { vi: 'Đã làm', ja: '解答済み' },
  'test.expand': { vi: 'Mở rộng ({count} câu hỏi)', ja: '{count}問を開く' },
  'test.collapse': { vi: 'Thu gọn', ja: '閉じる' },
  'test.fullscreen': { vi: 'Toàn màn hình', ja: '全画面' },
  'test.exitFullscreen': { vi: 'Thoát toàn màn hình', ja: '全画面を終了' },
  'test.unanswered': {
    vi: 'Còn {count} câu chưa trả lời.',
    ja: '未解答が{count}問あります。',
  },
  'test.submitAnyway': { vi: 'Nộp luôn', ja: 'このまま提出' },
  'test.check': { vi: 'Kiểm tra', ja: '答え合わせ' },
  'test.instantCheck': { vi: 'Chấm ngay khi chọn', ja: '選んだらすぐ採点' },
  'test.checkedProgress': {
    vi: 'Đã kiểm tra: đúng {correct}/{checked}',
    ja: '答え合わせ：{checked}問中{correct}問正解',
  },
  'test.keepGoing': { vi: 'Làm tiếp', ja: '続ける' },
  // Học thêm trên màn hình làm đề: bản dịch của từng câu.
  'test.showAllTranslations': { vi: 'Hiện tất cả bản dịch', ja: 'すべての訳を表示' },
  'test.hideAllTranslations': { vi: 'Ẩn tất cả bản dịch', ja: 'すべての訳を隠す' },
  // Ghi chú riêng của người học ở từng câu đề: màn hình làm đề và màn hình kết quả.
  'note.show': { vi: 'Ghi chú của tôi', ja: '自分のメモ' },
  'note.hide': { vi: 'Ẩn ghi chú', ja: 'メモを隠す' },
  'note.has': { vi: 'Câu này đã có ghi chú', ja: 'メモあり' },
  'note.placeholder': {
    vi: 'Ghi lại điều cần nhớ ở câu này: mẫu ngữ pháp, chỗ hay nhầm, câu ví dụ…',
    ja: 'この問題で覚えておきたいこと：文型、間違えやすい点、例文など',
  },
  'note.autosave': {
    vi: 'Tự động lưu trên trình duyệt này.',
    ja: 'このブラウザに自動保存されます。',
  },
  'note.saveFailed': {
    vi: 'Trình duyệt đang chặn bộ nhớ (ẩn danh hoặc đầy) — ghi chú này chưa được lưu.',
    ja: 'ブラウザの保存領域が使えません（シークレットモードや容量不足）。メモは保存されていません。',
  },

  // ── Luyện tập ──────────────────────────────────────────────────────────
  'practice.setup': { vi: 'Thiết lập luyện tập', ja: '練習の設定' },
  'practice.target': { vi: 'Luyện', ja: '練習する内容' },
  'practice.target.kanji': { vi: 'Chữ Hán', ja: '漢字' },
  'practice.target.words': { vi: 'Từ vựng ({count} từ)', ja: '熟語（{count}語）' },
  'practice.kanjiChar': { vi: 'Từ của chữ', ja: '漢字別' },
  'practice.mode': { vi: 'Kiểu trả lời', ja: '解答方式' },
  'practice.mode.choice': { vi: 'Trắc nghiệm', ja: '選択式' },
  'practice.mode.typing': { vi: 'Gõ đáp án', ja: '入力式' },
  'practice.direction': { vi: 'Chiều hỏi', ja: '出題の向き' },
  'practice.direction.jpToVi': { vi: 'Nhật → Việt', ja: '日本語 → ベトナム語' },
  'practice.direction.viToJp': { vi: 'Việt → Nhật', ja: 'ベトナム語 → 日本語' },
  'practice.direction.jpToHanViet': { vi: 'Nhật → Hán Việt', ja: '日本語 → 漢越音' },
  'practice.direction.hanVietToJp': { vi: 'Hán Việt → Nhật', ja: '漢越音 → 日本語' },
  'practice.direction.jpToReading': { vi: 'Nhật → Cách đọc', ja: '日本語 → 読み方' },
  'practice.partsHint': {
    vi: 'Đã chọn {picked}/{total} phần — chọn đủ rồi bấm Kiểm tra.',
    ja: '{picked}/{total} 選択済み — すべて選んでから答え合わせ。',
  },
  'practice.partMissing': { vi: 'Thẻ chữ không ghi âm này', ja: 'この読みはカードにありません' },
  'practice.partsScore': { vi: 'Đúng {correct}/{total} phần', ja: '{total}問中{correct}問正解' },
  'practice.ask.meaning': { vi: 'Nghĩa tiếng Việt là gì?', ja: '意味は？' },
  'practice.ask.kanjiMeaning': { vi: 'Chữ này nghĩa là gì?', ja: 'この漢字の意味は？' },
  'practice.ask.japanese': { vi: 'Từ tiếng Nhật là gì?', ja: '日本語では？' },
  'practice.ask.kanji': { vi: 'Chữ Hán nào?', ja: 'どの漢字？' },
  'practice.ask.hanViet': { vi: 'Âm Hán Việt là gì?', ja: '漢越音は？' },
  'practice.ask.reading': { vi: 'Đọc thế nào?', ja: '読み方は？' },
  'practice.ask.fill': { vi: 'Điền từ vào chỗ trống', ja: '（　）に入る言葉は？' },
  'practice.ask.translateVi': { vi: 'Dịch câu sang tiếng Việt', ja: 'ベトナム語に訳すと？' },
  'practice.ask.translateJp': { vi: 'Dịch câu sang tiếng Nhật', ja: '日本語に訳すと？' },
  'practice.tally': { vi: '{correct} câu đúng, {wrong} câu sai', ja: '正解{correct}問、不正解{wrong}問' },
  'practice.enterHint': { vi: 'Nhấn Enter để kiểm tra', ja: 'Enterで答え合わせ' },
  'practice.keysHint': { vi: 'Bấm phím 1–4 để chọn, 0 nếu không biết', ja: '1〜4キーで選択、0でわからない' },
  'practice.nextHint': { vi: 'Enter để sang câu tiếp', ja: 'Enterで次へ' },
  'practice.direction.kanjiReadings': { vi: 'Chữ → Hán Việt · On · Kun', ja: '漢字 → 漢越音・音・訓' },
  'practice.kanjiReadingsHint': {
    vi: 'Mỗi chữ là một thẻ: chọn cùng lúc âm Hán Việt, âm On và âm Kun rồi bấm Kiểm tra. Đúng cả ba mới tính đúng; âm nào thẻ chữ không ghi thì cột đó để trống.',
    ja: '1字につき1枚のカード：漢越音・音読み・訓読みをまとめて選んで答え合わせ。3つとも正解で正解。カードにない読みの欄は空欄になります。',
  },
  'practice.direction.sentence': { vi: 'Điền từ vào câu', ja: '例文の穴埋め' },
  'practice.direction.translateJpToVi': { vi: 'Dịch câu: Nhật → Việt', ja: '例文訳 日本語 → ベトナム語' },
  'practice.direction.translateViToJp': { vi: 'Dịch câu: Việt → Nhật', ja: '例文訳 ベトナム語 → 日本語' },
  'practice.withExample': {
    vi: 'Mỗi câu có hai phần trên cùng một thẻ: trả lời từ, rồi điền luôn từ đó vào một câu ví dụ.',
    ja: '1問は同じカードで2つ：単語に答えたら、そのまま例文の穴埋めに進みます。',
  },
  'practice.exampleStep': { vi: 'Điền từ vừa trả lời vào câu ví dụ', ja: '今の単語を例文に入れる' },
  'practice.group': { vi: 'Cụm từ', ja: 'グループ' },
  'practice.count': { vi: 'Số câu', ja: '問題数' },
  // Phần gập lại của khung thiết lập và dòng kể những gì nằm trong đó.
  'practice.more': { vi: 'Tuỳ chỉnh thêm', ja: '詳細設定' },
  'practice.moreHint': { vi: 'kiểu trả lời, số câu', ja: '解答方式・問題数' },
  'practice.start': { vi: 'Bắt đầu luyện', ja: '練習を始める' },
  'practice.progress': { vi: 'Câu {current}/{total}', ja: '{current}/{total}問' },
  'practice.relearn': { vi: 'Học lại', ja: '復習' },
  'practice.dontKnow': { vi: 'Không biết', ja: 'わからない' },
  'practice.dontKnowFeedback': { vi: 'Chưa nắm được', ja: 'まだ覚えていない' },
  'practice.relearnNote': {
    vi: 'Câu này sẽ được hỏi lại sau vài câu nữa, tới khi bạn trả lời đúng.',
    ja: 'この問題は数問後にもう一度出ます。正解するまで繰り返します。',
  },
  'practice.check': { vi: 'Kiểm tra', ja: '答え合わせ' },
  'practice.next': { vi: 'Câu tiếp theo', ja: '次の問題' },
  'practice.finish': { vi: 'Xem kết quả', ja: '結果を見る' },
  'practice.correct': { vi: 'Chính xác', ja: '正解' },
  'practice.wrong': { vi: 'Chưa đúng', ja: '不正解' },
  'practice.answerWas': { vi: 'Đáp án: {answer}', ja: '正解：{answer}' },
  'practice.typeHere': { vi: 'Gõ đáp án rồi nhấn Enter', ja: '答えを入力して Enter' },
  // Câu dịch: chép chữ của khu Luyện dịch bên minano_nihongo.
  'practice.wrongSentence': {
    vi: 'Chưa khớp câu mẫu — tạm tính là sai.',
    ja: '模範解答と一致しません（ひとまず不正解）。',
  },
  'practice.selfGraded': { vi: '(bạn tự xác nhận)', ja: '（自己採点）' },
  'practice.acceptOwn': { vi: 'Câu của tôi cũng đúng', ja: '自分の訳も正しい' },
  'practice.acceptOwnHint': {
    vi: 'Dịch đúng ý mà khác câu mẫu ở cách chọn từ thì tự xác nhận.',
    ja: '意味は合っていて言い回しだけが違う場合は、自分で正解にできます。',
  },
  'practice.showReading': { vi: 'Hiện cách đọc', ja: '読み方を表示' },
  'practice.hideReading': { vi: 'Ẩn cách đọc', ja: '読み方を隠す' },
  'practice.examples': { vi: 'Câu ví dụ', ja: '例文' },
  'practice.quit': { vi: 'Dừng luyện', ja: '練習をやめる' },
  'practice.noQuestion': {
    vi: 'Không dựng được câu hỏi nào từ bài này.',
    ja: 'この課からは問題を作れませんでした。',
  },

  // ── Kết quả ────────────────────────────────────────────────────────────
  'result.percent': { vi: '{percent}%', ja: '{percent}%' },
  'result.attemptNumber': { vi: 'Lần luyện thứ {count}', ja: '{count}回目の練習' },
  'result.score': { vi: '{correct}/{total} câu đúng', ja: '{total}問中{correct}問正解' },
  'result.again': { vi: 'Luyện lại', ja: 'もう一度' },
  'result.backToUnit': { vi: 'Về bài học', ja: 'レッスンに戻る' },
  'result.relearned': {
    vi: 'Đã học lại cho đúng {count} câu sai ngay trong phiên. Điểm vẫn tính theo lần trả lời đầu.',
    ja: '間違えた{count}問をセッション中に復習して正解しました。点数は最初の解答で計算します。',
  },
  'result.retryWrong': { vi: 'Luyện lại {count} câu sai', ja: '間違えた{count}問をやり直す' },
  'result.retryNote': {
    vi: 'Lượt luyện lại câu sai — không tính vào tiến độ của bài.',
    ja: '間違えた問題のやり直し — 課の進捗には記録されません。',
  },
  'result.review': { vi: 'Xem lại từng câu', ja: '問題を振り返る' },
  'result.yourAnswer': { vi: 'Bạn trả lời: {answer}', ja: 'あなたの解答：{answer}' },
  'result.skipped': { vi: 'Bỏ qua', ja: '未解答' },
  'result.dontKnow': { vi: 'Bạn chọn "Không biết"', ja: '「わからない」を選択' },
  'result.selfGraded': {
    vi: 'Bạn tự xác nhận câu này đúng: {answer}',
    ja: '自己採点で正解にした解答：{answer}',
  },
  'result.bySkill': { vi: 'Theo kỹ năng', ja: '技能別' },
  // Dải chuỗi ngày học ở màn kết quả (core/activity).
  'result.streak.met': {
    vi: 'Đạt mục tiêu hôm nay! Chuỗi {count} ngày liên tiếp 🎉',
    ja: '今日の目標達成！{count}日連続 🎉',
  },
  'result.streak.done': {
    vi: 'Hôm nay {answered} câu · chuỗi {count} ngày đang giữ vững',
    ja: '今日 {answered}問・{count}日連続キープ中',
  },
  'result.streak.remaining': {
    vi: 'Hôm nay {answered}/{goal} câu · còn {remaining} câu nữa để giữ chuỗi',
    ja: '今日 {answered}/{goal}問・あと{remaining}問で連続記録キープ',
  },

  // ── Lỗi ────────────────────────────────────────────────────────────────
  'error.contentIndex': {
    vi: 'Không tải được danh mục nội dung. Kiểm tra kết nối rồi thử lại.',
    ja: '教材の目次を読み込めませんでした。接続を確認して再試行してください。',
  },
  'error.unitNotFound': {
    vi: 'Bài học không tồn tại hoặc đã bị đổi tên.',
    ja: 'レッスンが存在しないか、名前が変更されています。',
  },

  // ── Tiêu đề tab trình duyệt ────────────────────────────────────────────
  'route.test': { vi: 'Kiểm tra nhập môn', ja: '入門テスト' },
  'route.unit': { vi: 'Bài học', ja: 'レッスン' },
  'route.practice': { vi: 'Luyện tập', ja: '練習' },
  'route.testRun': { vi: 'Làm bài', ja: '解答' },
  'route.result': { vi: 'Kết quả', ja: '結果' },
} as const satisfies Record<string, Entry>;

export type MessageKey = keyof typeof MESSAGES;
