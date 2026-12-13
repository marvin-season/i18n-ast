import { messageId } from "@marvin-season/i18n-ast/core";

// Keep demo defaults out of the editor's drafts and revision history.
const copy = [
  ["文档", "Docs", "ドキュメント", "Documentation", "문서"],
  ["词库管理", "Translations", "翻訳管理", "Traductions", "번역 관리"],
  ["语言", "Language", "言語", "Langue", "언어"],
  [
    "用原文写 React",
    "Write React in your language",
    "普段の言葉で React を書く",
    "Écrivez en React dans votre langue",
    "내 언어로 React 작성하기",
  ],
  [
    "从 JSX 自动提取词条，在浏览器里编辑、预览和发布译文。",
    "Extract text from JSX automatically. Edit, preview and publish translations in your browser.",
    "JSX からテキストを自動抽出し、ブラウザで翻訳を編集・プレビュー・公開。",
    "Extrayez automatiquement le texte du JSX. Modifiez, prévisualisez et publiez vos traductions dans le navigateur.",
    "JSX에서 텍스트를 자동으로 추출하고 브라우저에서 번역을 편집하고 미리 본 후 게시하세요.",
  ],
  [
    "复制命令",
    "Copy command",
    "コマンドをコピー",
    "Copier la commande",
    "명령어 복사",
  ],
  ["已复制", "Copied", "コピーしました", "Copié", "복사 완료"],
  [
    "请手动复制",
    "Copy manually",
    "手動でコピーしてください",
    "Copiez manuellement",
    "직접 복사하세요",
  ],
  [
    "更多示例",
    "More examples",
    "その他の例",
    "Autres exemples",
    "더 많은 예시",
  ],
  ["购物车", "Cart", "カート", "Panier", "장바구니"],
  ["会议时间", "Meeting time", "会議時間", "Heure de réunion", "회의 시간"],
] as const;

export function withSiteCopy(messages: Record<string, Record<string, string>>) {
  const result = { ...messages };
  for (const [index, code] of ["en", "ja", "fr", "ko"].entries()) {
    if (!messages[code]) continue;
    result[code] = {
      ...Object.fromEntries(
        copy.map((row) => [messageId(row[0]), row[index + 1]]),
      ),
      ...messages[code],
    };
  }
  return result;
}
