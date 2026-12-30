import React, { useState, useCallback, useEffect } from "react";
import { AppState, Platform, StatusBar, View } from "react-native";
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  NavigationContainer,
  useNavigationContainerRef,
  DarkTheme,
  DefaultTheme,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { Page } from "./monitoring/Page";
import { failure } from "./monitoring/sentry";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { PortalProvider } from "react-native-promise-portal";
import { KeyboardProvider } from "react-native-keyboard-controller";
import * as SplashScreen from "expo-splash-screen";
import { VideoWindowHost } from "./components/VideoWindow";
import { ForegroundMessages } from "./ForegroundMessages";
import { useUI } from "./hooks/useUI";
import type { Routes } from "./navigation";
import Auth from "./screens/Auth";
import { touchLogin, useAuthStore } from "./auth/store";
import { AdScreen, useLaunchAd } from "./screens/Launch/AdScreen";
import Launch from "./screens/Launch";
import Home from "./screens/Home";
import { SlidePage } from "./components/SlidePage";
import { Person } from "./screens/Profile";
import { Services } from "./screens/Services";
import { StoreFavorites } from "./screens/Library";
import { WriteReview } from "./screens/WriteReview";
import { Settings } from "./screens/Settings";
import { MessageGroup } from "./screens/Inbox";
import { Chat } from "./screens/Chat";
import { Topic, Connections, Shop, Product, Block } from "./screens/Showcase";
import PostDetail from "./screens/PostDetail";
import { releaseLaunchOverlay, syncUpdates } from "./updates";
import { startLaunchUpdate, downloadStatus, type UpdateStatus } from "./ota";
import PreviewAdmin from "../PreviewAdmin";
const Stack = createStackNavigator<Routes>();
const client = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error) => failure(error, "mutation"),
  }),
  queryCache: new QueryCache({ onError: (error) => failure(error, "query") }),
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});
if (Platform.OS !== "web")
  void SplashScreen.preventAutoHideAsync().catch(() => {});
function Shell({
  video,
  setVideo,
}: {
  video: boolean;
  setVideo: (video: boolean) => void;
}) {
  const { width, c, dark } = useUI();
  const [launched, setLaunched] = useState(false),
    [updated, setUpdated] = useState(false);
  const layout = useCallback(() => {
    if (Platform.OS !== "web") void SplashScreen.hideAsync().catch(() => {});
    requestAnimationFrame(() => setLaunched(true));
  }, []);
  const account = useAuthStore((s) => s.session?.userId);
  useEffect(() => {
    client.removeQueries({
      predicate: ({ queryKey: [key, user] }) =>
        ["chat", "chats", "chat-image"].includes(String(key)) &&
        user !== account,
    });
  }, [account]);
  const restoring = useAuthStore((s) => s.status === "restoring");
  const auth = useAuthStore((s) => s.open);
  const showLaunch =
    Platform.OS === "web" && window.location.hash.split("?")[0] === "#launch";
  const [status, setStatus] = useState<UpdateStatus | undefined>(() => {
    if (!showLaunch) return;
    const percent = new URLSearchParams(window.location.hash.split("?")[1]).get(
      "ota",
    );
    if (percent && /^\d{1,3}$/.test(percent))
      return downloadStatus(Number(percent), 100);
  });
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") touchLogin(true);
    });
    return () => sub.remove();
  }, []);
  const nav = useNavigationContainerRef<Routes>();

  const [navigationReady, setNavigationReady] = useState(false);
  useEffect(() => {
    if (!navigationReady) return;
    return startLaunchUpdate(syncUpdates, setStatus, () => setUpdated(true));
  }, [navigationReady]);
  const placement = useLaunchAd(updated, showLaunch || auth);
  const ready = updated && placement.settled;

  useEffect(() => {
    if (ready) releaseLaunchOverlay();
  }, [ready]);
  return (
    <View
      onTouchStart={() => touchLogin()}
      style={{
        width,
        alignSelf: "center",
        flex: 1,
        backgroundColor: c.card,
        overflow: "hidden",
      }}
    >
      <StatusBar
        hidden={video && !auth}
        translucent
        backgroundColor="transparent"
        barStyle={
          dark || (ready && placement.ad) || (video && !auth)
            ? "light-content"
            : "dark-content"
        }
      />
      {launched && !restoring && !showLaunch && (
        <SafeAreaView
          pointerEvents={auth ? "none" : "auto"}
          accessibilityElementsHidden={auth}
          importantForAccessibility={auth ? "no-hide-descendants" : "auto"}
          edges={["left", "right"]}
          style={{ flex: 1, backgroundColor: c.card }}
        >
          <NavigationContainer
            ref={nav}
            onStateChange={() => {
              const active = nav.getCurrentRoute();
              if (active && active.name !== "Home") placement.close();
              setVideo(
                active?.name === "PostDetail" && !!active.params.post.video,
              );
            }}
            theme={dark ? DarkTheme : DefaultTheme}
            onReady={() =>
              requestAnimationFrame(() => {
                setNavigationReady(true);
              })
            }
          >
            <Stack.Navigator
              screenLayout={({ route, children }) => (
                <Page
                  entity={
                    route.name === "PostDetail"
                      ? route.params.post.id
                      : undefined
                  }
                  name={
                    route.name === "PostDetail" && route.params.post.video
                      ? "Video"
                      : route.name
                  }
                >
                  {route.name === "PostDetail" && route.params.post.video ? (
                    children
                  ) : (
                    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                      {children}
                    </SafeAreaView>
                  )}
                </Page>
              )}
              detachInactiveScreens={Platform.OS === "web"}
              screenOptions={{
                headerShown: false,
                cardStyle: { flex: 1 },
                animation: "none",
                gestureEnabled: false,
              }}
            >
              <Stack.Screen name="Home" component={Home} />
              <Stack.Group
                screenOptions={{
                  presentation: "transparentModal",
                  cardStyle: { flex: 1, backgroundColor: "transparent" },
                }}
                screenLayout={({ route, children }) => (
                  <Page
                    name={route.name}
                    entity={
                      route.params &&
                      ("shopId" in route.params
                        ? route.params.shopId
                        : "userId" in route.params
                          ? route.params.userId
                          : "target" in route.params
                            ? route.params.target.shopId
                            : undefined)
                    }
                    item={
                      route.params &&
                      ("productId" in route.params
                        ? route.params.productId
                        : "itemId" in route.params
                          ? route.params.itemId
                          : undefined)
                    }
                  >
                    <SlidePage
                      vertical={route.name === "Shop" && route.params?.fromMap}
                    >
                      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                        {children}
                      </SafeAreaView>
                    </SlidePage>
                  </Page>
                )}
              >
                <Stack.Screen name="Settings" component={Settings} />
                <Stack.Screen name="Topic" component={Topic} />
                <Stack.Screen name="Person" component={Person} />
                <Stack.Screen name="Connections" component={Connections} />
                <Stack.Screen name="WriteReview" component={WriteReview} />
                <Stack.Screen
                  name="StoreFavorites"
                  component={StoreFavorites}
                />
                <Stack.Screen name="MessageGroup" component={MessageGroup} />
                <Stack.Screen name="Chat" component={Chat} />
                <Stack.Screen name="Services" component={Services} />
                <Stack.Screen name="Shop" component={Shop} />
                <Stack.Screen name="Block" component={Block} />
                <Stack.Screen name="Product" component={Product} />
              </Stack.Group>
              <Stack.Screen
                name="PostDetail"
                component={PostDetail}
                options={{
                  presentation: "transparentModal",
                  cardStyle: { flex: 1, backgroundColor: "transparent" },
                }}
              />
            </Stack.Navigator>
          </NavigationContainer>
          {navigationReady && !auth && <ForegroundMessages nav={nav} />}
        </SafeAreaView>
      )}
      {auth && (
        <Page name="Auth">
          <Auth />
        </Page>
      )}
      {placement.ad && (
        <AdScreen
          ad={placement.ad}
          visible={ready}
          loaded={placement.loaded}
          close={placement.close}
          open={(shopId) => {
            if (nav.isReady() && nav.getCurrentRoute()?.name === "Home")
              nav.navigate("Shop", { shopId });
          }}
        />
      )}
      {!ready && <Launch onLayout={layout} status={status} />}
    </View>
  );
}
export default function Root() {
  const [video, setVideo] = useState(false);
  const auth = useAuthStore((s) => s.open);
  const { c } = useUI();
  return (
    <GestureHandlerRootView
      style={{
        flex: 1,
        backgroundColor: Platform.OS === "web" ? "#85899126" : c.card,
      }}
    >
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <KeyboardProvider
          statusBarTranslucent
          navigationBarTranslucent
          preserveEdgeToEdge
        >
          <QueryClientProvider client={client}>
            <PortalProvider>
              <VideoWindowHost hideStatus={video && !auth}>
                <Shell video={video} setVideo={setVideo} />
              </VideoWindowHost>
              <PreviewAdmin />
            </PortalProvider>
          </QueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
