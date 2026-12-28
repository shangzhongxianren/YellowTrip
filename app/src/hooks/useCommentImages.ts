import React, { useState } from "react";
import { Platform, Alert } from "react-native";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { MAX_REVIEW_IMAGES } from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
export async function uploadImage(asset: Picker.ImagePickerAsset) {
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > 1600)
    ctx.resize(asset.width > asset.height ? { width: 1600 } : { height: 1600 });
  const picture = await ctx.renderAsync();
  try {
    const result = await picture.saveAsync({
      compress: 0.82,
      format: SaveFormat.JPEG,
    });
    const form = new FormData();
    if (Platform.OS === "web")
      form.append("file", await (await fetch(result.uri)).blob(), "review.jpg");
    else
      form.append("file", {
        uri: result.uri,
        name: "review.jpg",
        type: "image/jpeg",
      } as unknown as Blob);
    return (await api.uploadReview(form)).url;
  } finally {
    picture.release();
    ctx.release();
  }
}

export function useCommentImages() {
  const [photos, select] = useState<Picker.ImagePickerAsset[]>([]),
    [progress, setProgress] = useState(0);
  const sent = React.useRef(new Map<string, string>());
  async function pick() {
    if (photos.length >= MAX_REVIEW_IMAGES) return;
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: MAX_REVIEW_IMAGES - photos.length,
        quality: 1,
      });
      if (result.canceled) return;
      if (result.assets.length + photos.length > MAX_REVIEW_IMAGES)
        Alert.alert("最多可添加六张图片");
      select((current) =>
        Array.from(
          new Map(
            [...current, ...result.assets].map((asset) => [asset.uri, asset]),
          ).values(),
        ).slice(0, MAX_REVIEW_IMAGES),
      );
    } catch {
      Alert.alert("暂时无法读取相册");
    }
  }

  async function uploadAll() {
    try {
      const images: string[] = [];
      for (const asset of photos) {
        setProgress(images.length + 1);
        const url = sent.current.get(asset.uri) ?? (await uploadImage(asset));
        sent.current.set(asset.uri, url);
        images.push(url);
      }
      return images;
    } finally {
      setProgress(0);
    }
  }
  return { photos, select, pick, progress, uploadAll };
}
