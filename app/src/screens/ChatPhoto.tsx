import React, { useState } from "react";
import { Modal, View, Alert, Keyboard } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react-native";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { api } from "../api/client";
import { Label, Tap, yellow } from "../components";
import { NetworkImage, ImageSkeleton } from "../components/NetworkImage";
import { chatStorage } from "../auth/store";
import { useUI } from "../hooks/useUI";

// The chat API sends private JPEGs inline. Keep a bounded ring in the
// encrypted account vault, which is cleared on sign-out or session expiry.
const slots = 12;
function cachedImage(uid: string, imageId: string, data?: string) {
  try {
    const index = chatStorage(uid, "photo-index");
    if (!index) return;
    const ring: { keys: string[]; next: number } = JSON.parse(
      index.read() ?? '{"keys":[],"next":0}',
    );
    const hit = ring.keys.indexOf(imageId);
    const slot = hit >= 0 ? hit : ring.next;
    const entry = chatStorage(uid, "photo:" + slot);
    // Check identity even if the app exited between writing a slot and its index.
    const prefix = imageId + "\n";
    if (!data) {
      const value = hit >= 0 && entry?.read();
      return value && value.startsWith(prefix)
        ? value.slice(prefix.length)
        : undefined;
    }
    if (data.length > 2800000) return;
    entry?.write(prefix + data);
    ring.keys[slot] = imageId;
    ring.next = (slot + 1) % slots;
    index.write(JSON.stringify(ring));
  } catch {
    // Cache failures should not prevent displaying a message.
  }
}

function Preview({
  uri,
  close,
  confirm,
  imageId,
}: {
  imageId?: string;
  uri: string;
  close: () => void;
  confirm?: () => void;
}) {
  return (
    <Modal visible onRequestClose={close} animationType="fade">
      <View
        style={{ flex: 1, backgroundColor: "#1E1B17", paddingVertical: 48 }}
      >
        <NetworkImage
          uri={uri}
          imageId={imageId}
          contentFit="contain"
          style={{ flex: 1 }}
        />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-around",
            padding: 12,
          }}
        >
          <Tap onPress={close} style={{ padding: 12 }}>
            <Label color="white">{confirm ? "取消" : "关闭"}</Label>
          </Tap>
          {confirm && (
            <Tap
              onPress={confirm}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 16,
                backgroundColor: yellow,
              }}
            >
              <Label bold color="#17191d">
                发送图片
              </Label>
            </Tap>
          )}
        </View>
      </View>
    </Modal>
  );
}

export function PickPhoto({
  disabled,
  send,
}: {
  disabled: boolean;
  send: (jpeg: string) => void;
}) {
  const { c } = useUI();
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<{ uri: string; jpeg: string }>();
  async function pick() {
    Keyboard.dismiss();
    setBusy(true);
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 1,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const ctx = ImageManipulator.manipulate(asset.uri);
      try {
        if (Math.max(asset.width, asset.height) > 1600)
          ctx.resize(
            asset.width > asset.height ? { width: 1600 } : { height: 1600 },
          );
        const image = await ctx.renderAsync();
        try {
          const { uri, base64 } = await image.saveAsync({
            compress: 0.78,
            format: SaveFormat.JPEG,
            base64: true,
          });
          if (!base64 || base64.length > 2800000)
            return Alert.alert("图片过大，请换一张");
          setPhoto({ uri, jpeg: base64 });
        } finally {
          image.release();
        }
      } finally {
        ctx.release();
      }
    } catch {
      Alert.alert("图片读取失败，请重新选择");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Tap
        accessibilityLabel="选择图片"
        disabled={disabled || busy}
        onPress={() => void pick()}
        style={{ padding: 7 }}
      >
        <ImagePlus size={23} color={c.ink} />
      </Tap>
      {photo && (
        <Preview
          uri={photo.uri}
          close={() => setPhoto(undefined)}
          confirm={() => {
            setPhoto(undefined);
            send(photo.jpeg);
          }}
        />
      )}
    </>
  );
}
export function ChatPhoto({
  uid,
  id,
  line,
}: {
  uid: string;
  id: string;
  line: string;
}) {
  const [open, setOpen] = useState(false);
  const imageId = JSON.stringify([uid, id, line]);
  const q = useQuery({
    queryKey: ["chat-image", uid, id, line],
    queryFn: async ({ signal }) => {
      const saved = cachedImage(uid, imageId);
      if (saved) return "data:image/jpeg;base64," + saved;
      const { imageData } = await api.chats(id, undefined, line);
      if (!imageData) throw Error("Missing image");
      if (!signal.aborted) cachedImage(uid, imageId, imageData);
      return "data:image/jpeg;base64," + imageData;
    },
    staleTime: Infinity,
    gcTime: 30000,
    retry: 1,
  });
  if (!q.data)
    return q.isError ? (
      <Tap onPress={() => void q.refetch()}>
        <Label muted>图片加载失败，点击重试</Label>
      </Tap>
    ) : (
      <View
        style={{
          width: 156,
          height: 156,
          borderRadius: 23,
          overflow: "hidden",
        }}
      >
        <ImageSkeleton />
      </View>
    );
  return (
    <>
      <Tap accessibilityLabel="查看图片" onPress={() => setOpen(true)}>
        <NetworkImage
          uri={q.data}
          imageId={imageId}
          fallback={<Label muted>图片暂不可用</Label>}
          style={{ width: 156, height: 156, borderRadius: 23 }}
        />
      </Tap>
      {open && (
        <Preview uri={q.data} imageId={imageId} close={() => setOpen(false)} />
      )}
    </>
  );
}
