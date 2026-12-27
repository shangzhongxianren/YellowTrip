import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useEffect,
} from "react";
import {
  BackHandler,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  View,
} from "react-native";
import { Screen, ScreenContainer } from "react-native-screens";

// An Android Dialog keeps its own system bars. Render in the activity window
// instead, outside the phone-width shell and any scroll clipping.
const Host = createContext<((node: React.ReactNode) => void) | null>(null);

export function VideoWindowHost({
  children,
  hideStatus,
}: React.PropsWithChildren<{ hideStatus: boolean }>) {
  const [layer, setLayer] = useState<React.ReactNode>(null);
  if (Platform.OS !== "android") return <>{children}</>;
  return (
    <Host.Provider value={setLayer}>
      <ScreenContainer enabled style={{ flex: 1 }}>
        <Screen
          enabled
          activityState={2}
          style={StyleSheet.absoluteFill}
          navigationBarHidden={!!layer}
          statusBarHidden={hideStatus || !!layer}
        >
          {/* Keep the TextureView attached when accessibility changes on exit. */}
          <View
            collapsable={false}
            style={{ flex: 1 }}
            importantForAccessibility={layer ? "no-hide-descendants" : "auto"}
          >
            {children}
          </View>
          {layer}
        </Screen>
      </ScreenContainer>
    </Host.Provider>
  );
}

export function VideoWindow({
  children,
  exit,
}: React.PropsWithChildren<{ exit: () => void }>) {
  const host = useContext(Host);
  useLayoutEffect(() => {
    if (!host) return;
    host(children);
    return () => host(null);
  }, [host, children]);
  useEffect(() => {
    if (!host) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      exit();
      return true;
    });
    return () => sub.remove();
  }, [host, exit]);
  if (host) return null;
  return (
    <Modal
      transparent
      visible
      animationType="none"
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={exit}
    >
      <StatusBar hidden />
      {children}
    </Modal>
  );
}
