import React from "react";
import { View, ScrollView } from "react-native";
import { SvgXml } from "react-native-svg";
import { Label, Button, Tap } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import { artwork } from "../../../artwork";
import { providers } from "../helpers/providers";
export function Welcome({
  start,
  terms,
  provider,
}: {
  start: (method: "sms" | "email") => void;
  terms: React.ReactNode;
  provider: (name: string) => void;
}) {
  const { dark, c, size, width } = useUI();
  const scale = Math.min(1, width / 390);
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: 18 }}>
      <View
        className="flex-1 items-center justify-center"
        style={{ minHeight: size(170) }}
      >
        <View className="flex-row items-center gap-3">
          <SvgXml
            xml={artwork["brand/yellow-trip"]}
            width={54 * scale}
            height={54 * scale}
          />
          <SvgXml
            xml={artwork[dark ? "brand/wordmark-dark" : "brand/wordmark-light"]}
            width={202 * scale}
            height={39 * scale}
          />
        </View>
        <Label
          muted
          variant="quote"
          style={{ letterSpacing: 3, marginTop: 26 }}
        >
          像当地人一样旅行
        </Label>
      </View>
      <View style={{ gap: 18, marginVertical: size(38) }}>
        <Button
          size="lg"

          label="邮箱登录 / 注册"
          onPress={() => start("email")}
        />
      </View>
      <View className="items-center" style={{ paddingVertical: 22, gap: 16 }}>
        <Label size={13} muted>
          其他登录方式
        </Label>
        <View className="flex-row gap-10">
          {providers
            .filter((p) => p.name === "Google")
            .map(({ name, xml }) => (
              <Tap
                key={name}
                accessibilityLabel={name + " 登录"}
                onPress={() => provider(name)}
                className="items-center gap-2"
              >
                <View
                  className="rounded-full items-center justify-center"
                  style={{
                    width: 48,
                    height: 48,
                    borderWidth: 1,
                    borderColor: c.line,
                    backgroundColor: c.card,
                    boxShadow: c.shadow,
                  }}
                >
                  <SvgXml
                    xml={xml.replace("currentColor", c.ink)}
                    height={23}
                    width={23}
                  />
                </View>
                <Label size={13} muted>
                  {name}
                </Label>
              </Tap>
            ))}
        </View>
      </View>
      <View style={{ marginTop: 22 }}>{terms}</View>
    </ScrollView>
  );
}
