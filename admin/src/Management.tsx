import { businessError } from "@yellow-trip/contract/schemas";
import { useState } from "react";
import { Plus, MapPin, Store, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import { useDirectory, useAreas, type Area, type Shop } from "./directory";
import { useQueryClient } from "@tanstack/react-query";
import { money } from "./Recharge";
const opts = (items: string[]) =>
  [...new Set(items.filter(Boolean))].map((x) => <option key={x}>{x}</option>);
export function RegionPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const { areas } = useAreas();
  const a = areas.find((x) => x.id === value);
  const group = areas.filter((x) => x.country === a?.country);
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1.5">
          国家
          <select
            value={a?.country ?? ""}
            onChange={(e) =>
              onChange(
                areas.find((x) => x.country === e.target.value)?.id ?? "",
              )
            }
          >
            <option disabled value="">
              请选择
            </option>
            {opts(areas.map((x) => x.country))}
          </select>
        </label>
        <label className="grid gap-1.5">
          城市
          <select
            value={a?.city ?? ""}
            disabled={!a}
            onChange={(e) =>
              onChange(group.find((x) => x.city === e.target.value)?.id ?? "")
            }
          >
            <option disabled value="">
              请选择
            </option>
            {opts(group.map((x) => x.city))}
          </select>
        </label>
      </div>
      <label className="grid gap-1.5">
        地区
        <select
          value={value}
          disabled={!a}
          onChange={(e) => onChange(e.target.value)}
        >
          <option disabled value="">
            请选择
          </option>
          {group
            .filter((x) => x.city === a?.city)
            .map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
              </option>
            ))}
        </select>
      </label>
    </div>
  );
}

export function Management({ merchant }: { merchant: boolean }) {
  const { areas, label, query } = useAreas();
  const { shops, saveArea, saveShop } = useDirectory();
  const cache = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState(""),
    [country, setCountry] = useState(""),
    [city, setCity] = useState("");
  const [area, setArea] = useState<Area | null>(null),
    [shop, setShop] = useState<Shop | null>(null),
    [id, setId] = useState(-1);
  const title = merchant ? "商户" : "地区";
  const match = (a?: Area) =>
    (!country || a?.country === country) && (!city || a?.city === city);
  const areasShown = areas.filter(
    (a) => match(a) && label(a.id).includes(filter.trim()),
  );
  const merchants = shops
    .map((s, i) => ({ ...s, i }))
    .filter(
      (s) =>
        match(areas.find((a) => a.id === s.region)) &&
        [s.name, s.address, "M" + (s.i + 1001), label(s.region)]
          .join(" ")
          .toLowerCase()
          .includes(filter.trim().toLowerCase()),
    );
  function open(i: number) {
    setId(i);
    if (merchant)
      setShop(
        shops[i] ?? {
          name: "",
          category: "",
          address: "",
          active: true,
          region: areas[0]?.id ?? "",
        },
      );
    else
      setArea(
        areas[i] ?? { name: "", country: country || "中国", city, id: "" },
      );
  }
  function close() {
    setArea(null);
    setShop(null);
  }
  const duplicate = area
    ? areas.some(
        (a) =>
          a.id !== area.id &&
          a.country === area.country.trim() &&
          a.city === area.city.trim() &&
          a.name === area.name.trim(),
      )
    : shop &&
      shops.some(
        (s, i) =>
          i !== id && s.name === shop.name.trim() && s.region === shop.region,
      );
  const invalid =
    duplicate ||
    (area
      ? !(area.name.trim() && area.country.trim() && area.city.trim())
      : !(shop?.name.trim() && shop.category.trim() && shop.region));
  async function save() {
    if (invalid || busy) return;
    setBusy(true);
    try {
      if (area)
        await saveArea({
          id: area.id || crypto.randomUUID(),
          name: area.name.trim(),
          city: area.city.trim(),
          country: area.country.trim(),
        });
      if (shop)
        await saveShop(
          {
            ...shop,
            name: shop.name.trim(),
            category: shop.category.trim(),
            address: shop.address.trim(),
          },
          id,
        );
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["admin"] }),
        cache.invalidateQueries({ queryKey: ["regions"] }),
      ]);
      close();
      setCity("");
      setCountry("");
      setFilter("");
    } catch (e) {
      window.alert(
        e instanceof Error ? e.message : businessError("UNAVAILABLE"),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex items-center justify-between">
        <h1>{title}管理</h1>
        <Button onClick={() => open(-1)}>
          <Plus />
          新增{title}
        </Button>
      </div>
      <Card className="!p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-5">
          <Input
            className="max-w-72"
            placeholder={
              merchant ? "搜索商户、编号或地址" : "搜索国家、城市或地区"
            }
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <select
            aria-label="筛选国家"
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setCity("");
            }}
          >
            <option value="">全部国家</option>
            {opts(areas.map((a) => a.country))}
          </select>
          <select
            aria-label="筛选城市"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            <option value="">全部城市</option>
            {opts(
              areas
                .filter((a) => !country || a.country === country)
                .map((a) => a.city),
            )}
          </select>
          <small className="ml-auto">
            共 {merchant ? merchants.length : areasShown.length} 条
          </small>
        </div>
        {query.isError && (
          <Button variant="outline" onClick={() => query.refetch()}>
            地区加载失败，重试
          </Button>
        )}
        <div className="overflow-auto">
          <table>
            <thead>
              <tr>
                {(merchant
                  ? ["商户名称", "分类", "所在地区", "可用余额", "状态", "操作"]
                  : ["地区", "国家", "城市", "关联商户", "操作"]
                ).map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {merchant
                ? merchants.map((s) => (
                    <tr key={s.i}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Store className="size-10 rounded-lg bg-amber-50 p-2 text-amber-700" />
                          <div>
                            <b>{s.name}</b>
                            <small className="block">M{1001 + s.i}</small>
                          </div>
                        </div>
                      </td>
                      <td>{s.category}</td>
                      <td>
                        {label(s.region)}
                        <small className="block">{s.address}</small>
                      </td>
                      <td>{money((s.balanceMinor ?? 0) / 100)}</td>
                      <td>
                        <span
                          className={
                            "badge " +
                            (s.active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600")
                          }
                        >
                          {s.active ? "正常" : "已停用"}
                        </span>
                      </td>
                      <td>
                        <Button variant="ghost" onClick={() => open(s.i)}>
                          编辑
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() =>
                            (location.hash = "recharge/" + (s.i + 1))
                          }
                        >
                          <Wallet />
                          {s.active ? "充值" : "查看流水"}
                        </Button>
                      </td>
                    </tr>
                  ))
                : areasShown.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <MapPin size={16} />
                          <b>{a.name}</b>
                        </div>
                      </td>
                      <td>{a.country || "待补充"}</td>
                      <td>{a.city}</td>
                      <td>{shops.filter((s) => s.region === a.id).length}</td>
                      <td>
                        <Button
                          variant="ghost"
                          onClick={() => open(areas.indexOf(a))}
                        >
                          编辑
                        </Button>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
        {!(merchant ? merchants : areasShown).length && (
          <p className="text-center p-8 text-gray-500">
            {query.isPending ? "加载中…" : "暂无匹配结果"}
          </p>
        )}
      </Card>
      <Dialog open={!!area || !!shop} onOpenChange={(v) => !v && close()}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogTitle>
            {id < 0 ? "新增" : "编辑"}
            {title}
          </DialogTitle>
          <DialogDescription>
            {merchant
              ? "商户资料用于文章关联和管理员充值。"
              : "地区名称及所属国家、城市将同步展示在商户与文章中。"}
          </DialogDescription>
          {area && (
            <>
              <label>
                国家
                <Input
                  value={area.country}
                  onChange={(e) =>
                    setArea({ ...area, country: e.target.value })
                  }
                  list="countries"
                />
              </label>
              <datalist id="countries">
                {opts(areas.map((a) => a.country))}
              </datalist>
              <label>
                城市
                <Input
                  value={area.city}
                  onChange={(e) => setArea({ ...area, city: e.target.value })}
                  list="cities"
                />
              </label>
              <datalist id="cities">
                {opts(
                  areas
                    .filter((a) => a.country === area.country)
                    .map((a) => a.city),
                )}
              </datalist>
              <label>
                地区名称
                <Input
                  value={area.name}
                  onChange={(e) => setArea({ ...area, name: e.target.value })}
                />
              </label>
            </>
          )}
          {shop && (
            <>
              <label>
                商户名称
                <Input
                  value={shop.name}
                  onChange={(e) => setShop({ ...shop, name: e.target.value })}
                />
              </label>
              <label>
                分类
                <Input
                  placeholder="例如 餐饮、住宿"
                  value={shop.category}
                  onChange={(e) =>
                    setShop({ ...shop, category: e.target.value })
                  }
                />
              </label>
              <RegionPicker
                value={shop.region}
                onChange={(region) => setShop({ ...shop, region })}
              />
              <label>
                详细地址
                <Input
                  value={shop.address}
                  onChange={(e) =>
                    setShop({ ...shop, address: e.target.value })
                  }
                />
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={shop.active}
                  onChange={(e) =>
                    setShop({ ...shop, active: e.target.checked })
                  }
                />
                启用商户
              </label>
            </>
          )}
          {duplicate && <p role="alert">该{title}已存在</p>}
          <Button onClick={save} disabled={busy || !!invalid}>
            保存{title}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
