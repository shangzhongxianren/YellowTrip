import React from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  useAnimatedRef,
  scrollTo,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUI } from "../hooks/useUI";

type Dismiss = (after?: () => void) => void;
type Props = {
  onDismiss: () => void;
  backdropLabel: string;
  header: (dismiss: Dismiss) => React.ReactNode;
  children: React.ReactNode;
  footer: (dismiss: Dismiss) => React.ReactNode;
};

export function BottomSheet({
  onDismiss,
  backdropLabel,
  header,
  children,
  footer,
}: Props) {
  const { c } = useUI();
  const { bottom } = useSafeAreaInsets();
  const height = useSharedValue(0);
  const offset = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const closing = useSharedValue(false);
  const dragging = useSharedValue(false);
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const surface = React.useRef<View>(null);
  // Browsers can synthesize a click when a drag ends over its starting button.
  React.useEffect(() => {
    if (Platform.OS !== "web" || !surface.current) return;
    const node = surface.current as unknown as HTMLElement;
    let startY = 0;
    let moved = false;
    const start = (event: PointerEvent) => {
      startY = event.clientY;
      moved = false;
    };
    const move = (event: PointerEvent) => {
      if (event.buttons && Math.abs(event.clientY - startY) > 6) moved = true;
    };
    const click = (event: MouseEvent) => {
      if (moved && event.detail > 0) event.stopPropagation();
    };
    node.addEventListener("pointerdown", start, true);
    node.addEventListener("pointermove", move, true);
    node.addEventListener("click", click, true);
    return () => {
      node.removeEventListener("pointerdown", start, true);
      node.removeEventListener("pointermove", move, true);
      node.removeEventListener("click", click, true);
    };
  }, []);
  const afterClose = React.useRef<() => void>(undefined);
  const finish = () => {
    onDismiss();
    afterClose.current?.();
  };
  function hide() {
    "worklet";
    if (closing.value) return;
    closing.value = true;
    offset.value = withTiming(
      height.value,
      { duration: 190, easing: Easing.out(Easing.quad) },
      (finished) => {
        if (finished) runOnJS(finish)();
      },
    );
  }
  const dismiss: Dismiss = (after) => {
    if (closing.value) return;
    afterClose.current = after;
    hide();
  };
  const panel = useAnimatedStyle(() => ({
    opacity: height.value > 0 ? 1 : 0,
    transform: [{ translateY: offset.value }],
  }));
  const shade = useAnimatedStyle(() => ({
    opacity:
      height.value > 0 ? Math.max(0, 1 - offset.value / height.value) : 0,
  }));
  const onScroll = useAnimatedScrollHandler((e) => {
    // Reversing a sheet drag must return the panel before scrolling its contents.
    if (dragging.value && offset.value > 0 && e.contentOffset.y > 0) {
      scrollTo(scroll, 0, 0, false);
      return;
    }
    scrollY.value = Math.max(0, e.contentOffset.y);
  });
  const pan = (body: boolean) =>
    Gesture.Pan()
      .maxPointers(1)
      .activeOffsetY([-6, 6])
      .failOffsetX([-24, 24])
      .onStart(() => {
        if (closing.value) return;
        cancelAnimation(offset);
        dragging.value = true;
      })
      .onChange((e) => {
        if (closing.value || (body && scrollY.value > 1 && offset.value === 0))
          return;
        offset.value = Math.max(0, offset.value + e.changeY);
      })
      .onFinalize((e, success) => {
        if (!dragging.value || closing.value) return;
        dragging.value = false;
        if (offset.value === 0) return;
        const far = offset.value > Math.min(156, height.value * 0.28);
        const flick = e.velocityY > 850 && offset.value > 18;
        if (success && ((far && e.velocityY > -450) || flick)) hide();
        else
          offset.value = withSpring(0, {
            damping: 28,
            stiffness: 320,
            overshootClamping: true,
          });
      });
  return (
    <Modal transparent animationType="none" onRequestClose={() => dismiss()}>
      <GestureHandlerRootView style={{ flex: 1, justifyContent: "flex-end" }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "#15131366" },
            shade,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backdropLabel}
            style={StyleSheet.absoluteFill}
            onPress={() => dismiss()}
          />
        </Animated.View>
        <Animated.View
          ref={surface}
          accessibilityViewIsModal
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (!height.value && h > 0) {
              offset.value = h;
              offset.value = withTiming(0, {
                duration: 260,
                easing: Easing.out(Easing.cubic),
              });
            }
            height.value = h;
          }}
          style={[
            {
              backgroundColor: c.card,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              maxHeight: "88%",
              paddingHorizontal: 20,
              paddingBottom: bottom + 14,
            },
            panel,
          ]}
        >
          <GestureDetector gesture={pan(false)}>
            <View collapsable={false} style={{ paddingTop: 9 }}>
              <View
                style={{
                  alignSelf: "center",
                  width: 38,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: c.sub,
                  opacity: 0.38,
                }}
              />
              {header(dismiss)}
            </View>
          </GestureDetector>
          <GestureDetector
            gesture={Gesture.Simultaneous(Gesture.Native(), pan(true))}
            touchAction="pan-y"
          >
            <Animated.ScrollView
              ref={scroll}
              onScroll={onScroll}
              scrollEventThrottle={16}
              bounces={false}
              overScrollMode="never"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </Animated.ScrollView>
          </GestureDetector>
          {footer(dismiss)}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
