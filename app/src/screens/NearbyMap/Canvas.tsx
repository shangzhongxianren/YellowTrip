import React from "react";
import { WebView } from "react-native-webview";
import { apiOrigin } from "../../api/client";
import { mapDocument, updateMap, type MapProps } from "./document";

export function Canvas(props: MapProps) {
  const { browserKey } = props;
  const source = React.useMemo(
    () => ({ html: mapDocument(browserKey), baseUrl: apiOrigin + "/" }),
    [browserKey],
  );
  const ref = React.useRef<WebView>(null);
  const state = updateMap(props);
  const sync = React.useCallback(
    () =>
      ref.current?.injectJavaScript(
        "window.update && window.update(" + state + "); true;",
      ),
    [state],
  );
  React.useEffect(sync, [sync]);
  return (
    <WebView
      ref={ref}
      source={source}
      originWhitelist={["*"]}
      onShouldStartLoadWithRequest={(r) =>
        r.url === "about:blank" || r.url === source.baseUrl
      }
      javaScriptCanOpenWindowsAutomatically={false}
      allowFileAccess={false}
      geolocationEnabled={false}
      onLoadEnd={sync}
      onMessage={(e) => props.onSelect(e.nativeEvent.data)}
    />
  );
}
