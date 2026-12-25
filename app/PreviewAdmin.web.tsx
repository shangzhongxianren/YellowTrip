import React, { useState } from "react";
import { cities, posts } from "./feed";
import { useConfig } from "./config";

// Desktop-only controls for the design review. Nothing is published.
export default function PreviewAdmin() {
  const { config } = useConfig();
  const [open, setOpen] = useState(false),
    [city, setCity] = useState(0),
    [tab, setTab] = useState(1),
    [name, setName] = useState(""),
    [ids, setIds] = useState<number[]>([]);
  const list = posts.filter((p) => p.city === city);
  const canAdd =
    name.trim() &&
    ids.length &&
    ![
      "关注",
      "附近",
      ...cities,
      ...config.channels.map((x) => x.name),
    ].includes(name.trim());
  function add() {
    if (!canAdd) return;
    useConfig.setState({
      config: {
        ...config,
        channels: [...config.channels, { name: name.trim(), ids }],
      },
    });
    setTab(config.channels.length + 3);
    setName("");
    setIds([]);
  }
  React.useEffect(() => {
    const nav = document.querySelector(
      '[data-testid="channels"] .legend-list-scrollbar-x-hidden',
    );
    function wheel(event: Event) {
      const e = event as WheelEvent;
      if (nav && e.deltaY) {
        e.preventDefault();
        nav.scrollLeft += e.deltaY;
      }
    }
    nav?.addEventListener("wheel", wheel, { passive: false });
    return () => nav?.removeEventListener("wheel", wheel);
  });
  return (
    <aside id="sandbox">
      <style>{`
 #sandbox{position:fixed;right:16px;top:18px;z-index:5;color:#222;font:14px/1.6 system-ui,sans-serif}
 @media(max-width:820px){#sandbox{display:none}}
 #sandbox section{background:white;border-radius:18px;padding:20px;width:min(350px,90vw);max-height:92vh;overflow:auto;box-shadow:0 8px 60px #2222}
 #sandbox button,#sandbox select,#sandbox input{border-radius:9px;background:#f2f3f5;padding:6px 11px;cursor:pointer;color:#222}
 #sandbox button.main{background:#fdd803;font-weight:bold}
 #sandbox button:disabled{opacity:.4}
 #sandbox header,#sandbox label{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:9px}
 #sandbox p{font-size:12px;color:#777;margin:8px 0 14px}
 #sandbox input[type=checkbox]{accent-color:black;margin-right:6px}
 #sandbox hr{border-color:#eee;margin:16px 0}
 `}</style>
      {!open ? (
        <button onClick={() => setOpen(true)}>运营配置预览</button>
      ) : (
        <section>
          <header>
            <strong>首页运营配置</strong>
            <button onClick={() => setOpen(false)}>收起</button>
          </header>
          <p>仅作用于本次预览。收起后可在首页横向滚动频道栏，查看新增频道。</p>
          <header>
            <select
              aria-label="城市范围"
              value={city}
              onChange={(e) => setCity(+e.target.value)}
            >
              {cities.map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
            <select
              aria-label="频道范围"
              value={tab}
              onChange={(e) => setTab(+e.target.value)}
            >
              <option value={1}>城市推荐</option>
              {config.channels.map((x, i) => (
                <option key={x.name} value={i + 3}>
                  {x.name}
                </option>
              ))}
            </select>
          </header>
          <p>置顶优先于加权，修改后立即生效。</p>
          {list
            .filter(
              (p) => tab === 1 || config.channels[tab - 3].ids.includes(p.id),
            )
            .map((p) => {
              const match = (r: (typeof config.rules)[number]) =>
                r.tab === tab && r.city === city && r.id === p.id;
              const rule = config.rules.find(match);
              return (
                <label key={p.id}>
                  {p.shop}
                  <select
                    aria-label={p.shop + "排序"}
                    value={rule?.pin ? "pin" : rule?.weight ? "weight" : "auto"}
                    onChange={(e) => {
                      const rules = config.rules.filter((r) => !match(r));
                      if (e.target.value !== "auto")
                        rules.push({
                          tab,
                          city,
                          id: p.id,
                          ...(e.target.value === "pin"
                            ? { pin: 1 }
                            : { weight: 500 }),
                        });
                      useConfig.setState({ config: { ...config, rules } });
                    }}
                  >
                    <option value="auto">推荐</option>
                    <option value="weight">高权重</option>
                    <option value="pin">置顶</option>
                  </select>
                </label>
              );
            })}
          <hr />
          <strong>追加频道</strong>
          <header style={{ marginTop: 10 }}>
            <input
              style={{ width: 180 }}
              value={name}
              maxLength={8}
              onChange={(e) => setName(e.target.value)}
              placeholder="频道名称"
            />
            <button className="main" disabled={!canAdd} onClick={add}>
              添加
            </button>
          </header>
          <p>选择频道文章，首页按城市筛选。</p>
          {posts.map((p) => (
            <label key={p.id} style={{ justifyContent: "start" }}>
              <input
                type="checkbox"
                checked={ids.includes(p.id)}
                onChange={() =>
                  setIds(
                    ids.includes(p.id)
                      ? ids.filter((x) => x !== p.id)
                      : [...ids, p.id],
                  )
                }
              />
              {p.title}
            </label>
          ))}
        </section>
      )}
    </aside>
  );
}
