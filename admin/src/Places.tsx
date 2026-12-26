import { SkeletonRows } from "./ListSkeleton";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Languages, Plus, LocateFixed, MapPin, Trash2 } from "lucide-react";
import {
  Place,
  Places,
  Language,
  type PlaceEntry,
} from "@yellow-trip/contract/schemas";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { loadPlaces, savePlace, removePlace } from "./api";
import { mapSearch } from "./directory";

type Item = ReturnType<typeof Places.parse>[number];
type Kind = PlaceEntry["kind"];
const labels = { country: "国家", city: "城市", area: "区县" };
const kinds = Object.keys(labels) as Kind[];
function parent(item: Item, all: Item[]): string {
  if (item.kind === "country") return "";
  if (item.kind === "city")
    return (
      all.find((x) => x.kind === "country" && x.id === item.countryId)?.name ??
      ""
    );
  const city = all.find((x) => x.kind === "city" && x.id === item.cityId);
  return city ? parent(city, all) + " · " + city.name : "";
}
function Editor({
  initial,
  kind,
  all,
  close,
  refresh,
}: {
  initial?: Item;
  kind: Kind;
  all: Item[];
  close: () => void;
  refresh: () => Promise<void>;
}) {
  const title = (initial ? "编辑" : "添加") + labels[kind];
  const [name, setName] = useState(initial?.name ?? "");
  const [parentId, setParent] = useState(
    initial?.kind === "city"
      ? initial.countryId
      : initial?.kind === "area"
        ? initial.cityId
        : "",
  );
  const [names, setNames] = useState(
    Object.entries(initial?.translations ?? {}),
  );
  const [visible, setVisible] = useState(initial?.languages.join(", ") ?? "");
  const city = initial?.kind === "city" ? initial : null;
  const [lat, setLat] = useState(String(city?.lat ?? "")),
    [lng, setLng] = useState(String(city?.lng ?? "")),
    [radius, setRadius] = useState(String(city?.radiusKm ?? 30));
  const [notice, setNotice] = useState("");
  function locate() {
    if (!navigator.geolocation) {
      setNotice("浏览器不支持定位，请手动输入坐标");
      return;
    }
    setNotice("正在获取设备位置…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLat(coords.latitude.toFixed(6));
        setLng(coords.longitude.toFixed(6));
        setNotice("已填入当前位置，请核对城市中心。");
      },
      () => setNotice("无法定位，请检查权限或手动填写经纬度"),
      { timeout: 10000 },
    );
  }
  const save = useMutation({
    mutationFn: async () => {
      const translations: Record<string, string> = {};
      for (const [tag, value] of names) {
        const key = tag.trim().toLowerCase();
        if (
          !Language.safeParse(key).success ||
          !value.trim() ||
          translations[key]
        )
          throw Error("请检查语言代码、译名是否为空或重复");
        translations[key] = value.trim();
      }
      const languages = [
        ...new Set(
          visible
            .trim()
            .toLowerCase()
            .split(/[,，\s]+/)
            .filter(Boolean),
        ),
      ];
      const result = Place.safeParse({
        kind,
        name,
        id: initial?.id ?? crypto.randomUUID(),
        translations,
        languages,
        countryId: parentId,
        cityId: parentId,
        lat: lat ? Number(lat) : null,
        lng: lng ? Number(lng) : null,
        radiusKm: Number(radius),
      });
      if (!result.success)
        throw Error("请检查名称、所属地区、语言代码和定位范围");
      return savePlace(result.data, !!initial);
    },
    onSuccess: async () => {
      await refresh();
      close();
    },
  });
  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>
        {kind === "city"
          ? "城市中心和覆盖半径用于 App 匹配定位。新城市自动创建一个全市地区。"
          : "名称会用于 App 选区、商户和文章关联。"}
      </DialogDescription>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        {kind !== "country" && (
          <label className="grid gap-1">
            所属{kind === "city" ? "国家" : "城市"}
            <select
              required
              value={parentId}
              onChange={(e) => setParent(e.target.value)}
            >
              <option value="">请选择</option>
              {all
                .filter(
                  (x) => x.kind === (kind === "city" ? "country" : "city"),
                )
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {[parent(x, all), x.name].filter(Boolean).join(" · ")}
                  </option>
                ))}
            </select>
          </label>
        )}
        <label className="grid gap-1">
          {labels[kind]}名称
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            placeholder="未配置译名时的默认名称"
          />
        </label>
        {kind === "city" && (
          <div className="grid gap-2 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <b>定位范围</b>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={locate}
              >
                <LocateFixed />
                使用当前位置
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label>
                纬度
                <Input
                  type="number"
                  step="any"
                  required
                  min={-90}
                  max={90}
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                />
              </label>
              <label>
                经度
                <Input
                  type="number"
                  step="any"
                  required
                  min={-180}
                  max={180}
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                />
              </label>
              <label>
                半径 km
                <Input
                  type="number"
                  min={1}
                  max={500}
                  required
                  step="any"
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                />
              </label>
            </div>
            {notice && <small role="status">{notice}</small>}
            {lat && lng && (
              <a
                className="text-sm underline"
                href={mapSearch(lat + "," + lng)}
                target="_blank"
                rel="noreferrer"
              >
                在 Google 地图核对坐标
              </a>
            )}
          </div>
        )}
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <b>多语言名称</b>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNames([...names, ["", ""]])}
            >
              <Languages />
              添加译名
            </Button>
          </div>
          {names.map(([code, value], i) => (
            <div className="flex gap-2" key={i}>
              <Input
                className="w-28"
                list="languages"
                placeholder="en"
                required
                aria-label={"语言代码" + (i + 1)}
                value={code}
                onChange={(e) =>
                  setNames(
                    names.map((x, j) =>
                      j === i ? [e.target.value, value] : x,
                    ),
                  )
                }
              />
              <Input
                placeholder="译名"
                required
                maxLength={80}
                aria-label={"译名" + (i + 1)}
                value={value}
                onChange={(e) =>
                  setNames(
                    names.map((x, j) => (j === i ? [code, e.target.value] : x)),
                  )
                }
              />
              <Button
                variant="ghost"
                type="button"
                size="icon"
                aria-label="移除译名"
                onClick={() => setNames(names.filter((_, j) => i !== j))}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <datalist id="languages">
            {[
              "zh",
              "zh-Hans",
              "zh-Hant",
              "en",
              "ja",
              "ko",
              "th",
              "fr",
              "es",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
          <label className="grid gap-1">
            可见语言
            <Input
              value={visible}
              onChange={(e) => setVisible(e.target.value)}
              placeholder="全部语言，或填写 en, zh, ja"
            />
          </label>
          <small>留空表示不限语言。下级地区同时遵循上级限制。</small>
        </div>
        {save.isError && (
          <p role="alert" className="text-red-600">
            {save.error.message}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={close}>
            取消
          </Button>
          <Button disabled={save.isPending}>保存{labels[kind]}</Button>
        </div>
      </form>
    </DialogContent>
  );
}
export function PlacesPage() {
  const cache = useQueryClient(),
    list = useQuery({ queryKey: ["places"], queryFn: loadPlaces });
  const all = list.data ?? [];
  const [kind, choose] = useState<Kind>("country"),
    [filter, search] = useState("");
  const [editor, open] = useState<{ kind: Kind; initial?: Item }>(),
    [target, remove] = useState<Item>();
  async function refresh() {
    await Promise.all(
      ["places", "regions", "admin"].map((key) =>
        cache.invalidateQueries({ queryKey: [key] }),
      ),
    );
    search("");
  }
  const deletion = useMutation({
    mutationFn: removePlace,
    onSuccess: async () => {
      await refresh();
      remove(undefined);
    },
  });
  const rows = all.filter(
    (x) =>
      x.kind === kind &&
      [x.name, x.id, parent(x, all), ...Object.values(x.translations)]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  return (
    <>
      <div className="flex justify-between flex-wrap gap-3">
        <div>
          <h1>地区管理</h1>
          <small>
            先添加国家，再配置城市定位和区县。默认名称用于后台和未翻译的语言。
          </small>
        </div>
        <div className="flex flex-wrap gap-2">
          {kinds.map((k) => (
            <Button
              key={k}
              disabled={!list.data}
              variant={kind === k ? "default" : "outline"}
              onClick={() => {
                choose(k);
                open({ kind: k });
              }}
            >
              <Plus />
              添加{labels[k]}
            </Button>
          ))}
        </div>
      </div>
      <Card className="min-w-0 overflow-hidden !p-0">
        <div className="flex flex-wrap justify-between gap-3 px-5 pt-5">
          <div className="flex gap-1">
            {kinds.map((k) => (
              <Button
                key={k}
                aria-pressed={kind === k}
                variant={k === kind ? "default" : "ghost"}
                onClick={() => {
                  choose(k);
                  search("");
                }}
              >
                {labels[k]}{" "}
                {list.data && all.filter((x) => x.kind === k).length}
              </Button>
            ))}
          </div>
          <Input
            className="max-w-64"
            placeholder="搜索名称、译名或上级地区"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto">
          <table aria-busy={list.isPending} aria-label="地区列表">
            <thead>
              <tr>
                <th>{labels[kind]}名称</th>
                <th>{kind === "country" ? "城市数量" : "所属地区"}</th>
                <th>多语言名称</th>
                <th>可见语言</th>
                {kind === "city" && <th>定位中心与半径</th>}
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {list.isPending && (
                <SkeletonRows columns={kind === "city" ? 6 : 5} />
              )}
              {rows.map((x) => (
                <tr key={x.id}>
                  <td>
                    <b>{x.name}</b>
                  </td>
                  <td>
                    {kind === "country"
                      ? all.filter(
                          (y) => y.kind === "city" && y.countryId === x.id,
                        ).length
                      : parent(x, all)}
                  </td>
                  <td>
                    {Object.entries(x.translations).map(([l, n]) => (
                      <div key={l}>
                        <small>{l}</small>　{n}
                      </div>
                    ))}
                    {!Object.keys(x.translations).length && "默认名称"}
                  </td>
                  <td>{x.languages.join(" · ") || "不限"}</td>
                  {x.kind === "city" && (
                    <td>
                      {x.lat === null ? (
                        "待设置"
                      ) : (
                        <a
                          className="inline-flex gap-1 items-center"
                          target="_blank"
                          rel="noreferrer"
                          href={mapSearch(x.lat + "," + x.lng)}
                        >
                          <MapPin size={15} />
                          {x.lat}, {x.lng} · {x.radiusKm} km
                        </a>
                      )}
                    </td>
                  )}
                  <td>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => open({ kind, initial: x })}
                    >
                      编辑
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={() => {
                        deletion.reset();
                        remove(x);
                      }}
                    >
                      删除
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.isError ? (
          <p role="alert">
            {list.error.message}
            <Button onClick={() => list.refetch()}>重试</Button>
          </p>
        ) : (
          list.isSuccess &&
          !rows.length && <p className="py-8 text-center">暂无匹配地区</p>
        )}
      </Card>
      <Dialog open={!!editor} onOpenChange={(v) => !v && open(undefined)}>
        {editor && (
          <Editor
            {...editor}
            all={all}
            refresh={refresh}
            close={() => open(undefined)}
          />
        )}
      </Dialog>
      <Dialog open={!!target} onOpenChange={(v) => !v && remove(undefined)}>
        {target && (
          <DialogContent>
            <DialogTitle>
              删除{labels[target.kind]}「{target.name}」？
            </DialogTitle>
            <DialogDescription>
              删除后无法恢复。已有下级地区、商户或文章时会阻止删除。自动创建的全市地区随城市一起移除。
            </DialogDescription>
            {deletion.isError && (
              <p role="alert" className="text-red-600">
                {deletion.error.message}
              </p>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => remove(undefined)}>
                取消
              </Button>
              <Button
                disabled={deletion.isPending}
                onClick={() =>
                  deletion.mutate({ id: target.id, kind: target.kind })
                }
              >
                确认删除
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
