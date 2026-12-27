export type Mention = { id: string; nickname: string };
export function mentionParts(text: string, people: readonly Mention[]) {
  const names = [...people].sort(
    (a, b) => b.nickname.length - a.nickname.length,
  );
  const parts: { text: string; person?: Mention }[] = [];
  let start = 0;
  for (let i = text.indexOf("@"); i >= 0; i = text.indexOf("@", i + 1)) {
    if (/[A-Za-z0-9._%+-]$/.test(text.slice(0, i))) continue;
    const person = names.find(({ nickname }) => {
      const end = i + 1 + nickname.length;
      return (
        text.startsWith(nickname, i + 1) &&
        (!text[end] || !/^[\p{L}\p{N}\p{M}_-]/u.test(text.slice(end, end + 2)))
      );
    });
    if (!person) continue;
    if (start < i) parts.push({ text: text.slice(start, i) });
    start = i + 1 + person.nickname.length;
    parts.push({ text: text.slice(i, start), person });
    i = start - 1;
  }
  if (start < text.length) parts.push({ text: text.slice(start) });
  return parts;
}
// Resolve completed names even if the user pasted a sentence or typed past the debounce.
export function completedNames(text: string) {
  const names = new Set<string>();
  for (const match of text.matchAll(
    /(?:^|[^A-Za-z0-9._%+-])@([^@\s，。！？、,!?]{1,20})(?=[\s，。！？、,!?])/gu,
  )) {
    names.add(match[1]);
    if (names.size >= 10) break;
  }
  return [...names];
}
export function mentionAt(text: string, caret: number) {
  const before = text.slice(0, caret),
    start = before.lastIndexOf("@");
  if (start < 0) return;
  if (/[A-Za-z0-9._%+-]$/.test(before.slice(0, start))) return;
  const query = before.slice(start + 1);
  if (
    query.length > 20 ||
    /[\r\n，。！？、,!?]/.test(query) ||
    /\s/.test(query)
  )
    return;
  return { start, query };
}
