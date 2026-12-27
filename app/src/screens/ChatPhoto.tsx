import React, { useState } from "react";
import { Image, Modal, View, Alert, Keyboard } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react-native";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { api } from "../api/client";
import { Label, Tap, yellow } from "../components";
import { Skeleton } from "../components/Skeleton";
import { useUI } from "../hooks/useUI";

function Preview({
  uri,
  close,
  confirm,
}: {
  uri: string;
  close: () => void;
  confirm?: () => void;
}) {
  return (
    <Modal visible onRequestClose={close} animationType="fade">
      <View
        style={{ flex: 1, backgroundColor: "#101114", paddingVertical: 48 }}
      >
        <Image source={{ uri }} resizeMode="contain" style={{ flex: 1 }} />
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
                borderRadius: 24,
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
  const q = useQuery({
    queryKey: ["chat-image", uid, id, line],
    queryFn: async () => {
      const { imageData } = await api.chats(id, undefined, line);
      if (!imageData) throw Error("Missing image");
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
      <Skeleton style={{ width: 156, height: 156 }} />
    );
  return (
    <>
      <Tap accessibilityLabel="查看图片" onPress={() => setOpen(true)}>
        <Image
          source={{ uri: q.data }}
          style={{ width: 156, height: 156, borderRadius: 14 }}
        />
      </Tap>
      {open && <Preview uri={q.data} close={() => setOpen(false)} />}
    </>
  );
}
