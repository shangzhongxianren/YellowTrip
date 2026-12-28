import React from "react";
import { mapDocument, updateMap, type MapProps } from "./document";
export function Canvas(props: MapProps) {
  const ref = React.useRef<HTMLIFrameElement>(null);
  const { onSelect } = props;
  const state = updateMap(props);
  const sync = React.useCallback(
    () => ref.current?.contentWindow?.postMessage(state, "*"),
    [state],
  );
  React.useEffect(sync, [sync]);
  React.useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (e.source === ref.current?.contentWindow && typeof e.data === "string")
        onSelect(e.data);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [onSelect]);
  return (
    <iframe
      title="商家地图"
      sandbox="allow-scripts"
      ref={ref}
      srcDoc={mapDocument(props.browserKey)}
      onLoad={sync}
      style={{ border: 0, width: "100%", height: "100%" }}
    />
  );
}
