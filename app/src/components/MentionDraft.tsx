import React, { useMemo, useRef, useState } from "react";
import {
  TextInput,
  Text,
  Platform,
  View,
  StyleSheet,
  type TextInputProps,
} from "react-native";
import { useQueries } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuthStore } from "../auth/store";
import {
  completedNames,
  mentionAt,
  mentionParts,
  type Mention,
} from "./mentionText";
import { useUI } from "../hooks/useUI";
export const mentionBlue = "#2381E8";
export function useMentionDraft() {
  const input = useRef<TextInput>(null);
  const [text, write] = useState("");
  const [selection, select] = useState({ start: 0, end: 0 });
  const [known, save] = useState<Mention[]>([]);
  const [closed, close] = useState(false);
  const range =
    selection.start === selection.end
      ? mentionAt(text, selection.start)
      : undefined;
  const uid = useAuthStore((s) => s.session?.userId);
  const pending = completedNames(text)
    .filter((name) => !known.some((p) => p.nickname === name))
    .slice(0, Math.max(0, 10 - known.length));
  const matches = useQueries({
    queries: pending.map((name) => ({
      queryKey: ["mention-exact", uid, name],
      enabled: !!uid,
      staleTime: 60000,
      retry: false,
      queryFn: async () =>
        (await api.mentions(name)).items.find((p) => p.nickname === name) ??
        null,
    })),
  });
  const parts = mentionParts(text, [
    ...known,
    ...matches.flatMap((q) => (q.data ? [q.data] : [])),
  ]);
  const mentions = useMemo(
    () =>
      Array.from(
        new Map(
          parts.flatMap(({ person: p }) => (p ? [[p.id, p] as const] : [])),
        ).values(),
      ),
    [parts],
  );
  function remember(p: Mention) {
    if (
      known.some((k) => k.id === p.id && k.nickname === p.nickname) ||
      mentions.length >= 10
    )
      return;
    save((old) => [
      ...old.filter(
        (k) =>
          k.id !== p.id &&
          k.nickname !== p.nickname &&
          text.includes("@" + k.nickname),
      ),
      { id: p.id, nickname: p.nickname },
    ]);
  }
  function edit(value: string) {
    const cursor = Math.min(
      value.length,
      Math.max(0, selection.end + value.length - text.length),
    );
    select({ start: cursor, end: cursor });
    write(value);
    save((old) => old.filter((k) => value.includes("@" + k.nickname)));
    close(false);
  }
  function insert(value: string, start = selection.start) {
    const next = text.slice(0, start) + value + text.slice(selection.end);
    if (next.length > 1000) return;
    write(next);
    const pos = start + value.length;
    select({ start: pos, end: pos });
    input.current?.focus();
    requestAnimationFrame(() =>
      Platform.OS === "web"
        ? (input.current as unknown as HTMLTextAreaElement)?.setSelectionRange(
            pos,
            pos,
          )
        : input.current?.setSelection(pos, pos),
    );
  }
  const open = !!range && !closed;
  return {
    resolving: matches.some((q) => q.isLoading),
    input,
    text,
    edit,
    select,
    parts,
    mentions,
    open,
    query: range?.query ?? "",
    remember,
    insert,
    toggle() {
      if (open) {
        close(true);
        return;
      }
      close(false);
      if (!range)
        insert(
          /[A-Za-z0-9._%+-]$/.test(text.slice(0, selection.start)) ? " @" : "@",
        );
      else input.current?.focus();
    },
    pick(p: Mention) {
      if (!range) return;
      remember(p);
      insert("@" + p.nickname + " ", range.start);
      close(true);
    },
  };
}
export type Draft = ReturnType<typeof useMentionDraft>;
export function MentionInput({
  draft,
  style,
  ...props
}: TextInputProps & { draft: Draft }) {
  const { c } = useUI();
  const spans = draft.parts.map((p, i) => (
    <Text key={i} style={{ color: p.person ? mentionBlue : c.ink }}>
      {p.text}
    </Text>
  ));
  const web = Platform.OS === "web";
  const highlighted = web && draft.mentions.length > 0;
  const field = (
    <TextInput
      {...props}
      ref={draft.input}
      onChangeText={draft.edit}
      onSelectionChange={(e) => draft.select(e.nativeEvent.selection)}
      selectionColor={mentionBlue}
      style={[
        style,
        highlighted &&
          ({
            color: "transparent",
            backgroundColor: "transparent",
            caretColor: c.ink,
          } as TextInputProps["style"]),
      ]}
      {...(web ? { value: draft.text } : { children: <Text>{spans}</Text> })}
    />
  );
  if (!web) return field;
  return (
    <View style={{ overflow: "hidden" }}>
      {highlighted && (
        <Text pointerEvents="none" style={[style, StyleSheet.absoluteFill]}>
          {spans}
        </Text>
      )}
      {field}
    </View>
  );
}
