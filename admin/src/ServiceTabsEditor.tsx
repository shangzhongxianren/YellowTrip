import { useQuery } from "@tanstack/react-query";
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Footprints,
  HandHeart,
  Flower2,
  Leaf,
  Sun,
  Sparkles,
  Heart,
  Coffee,
  Scissors,
  Hotel,
  Utensils,
} from "lucide-react";
import {
  ServiceTabs,
  ServiceIcon,
  serviceIcon,
  ServicesPage,
  type ServiceLabel,
} from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { client, parse } from "./api";
const icons = {
  foot: ["足迹", Footprints],
  hands: ["手掌", HandHeart],
  flower: ["花朵", Flower2],
  leaf: ["叶子", Leaf],
  sun: ["太阳", Sun],
  sparkles: ["星光", Sparkles],
  heart: ["爱心", Heart],
  coffee: ["咖啡", Coffee],
  scissors: ["剪刀", Scissors],
  hotel: ["住宿", Hotel],
  food: ["餐饮", Utensils],
} as const;
export function ServiceTabsEditor({
  category,
  value,
  onChange,
}: {
  category: string;
  value?: ServiceLabel[] | null;
  onChange: (rows: ServiceLabel[] | null) => void;
}) {
  const query = useQuery({
    queryKey: ["service-tabs", category],
    queryFn: () =>
      parse(
        client.GET("/api/v1/home/services", {
          params: { query: { category, limit: "1" } },
        }),
        ServicesPage,
      ),
  });
  if (query.isPending) return <small>正在读取细分分类…</small>;
  if (!query.data)
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => void query.refetch()}
      >
        重新读取细分分类
      </Button>
    );
  const sources = query.data.categories;
  const configured = value === undefined ? query.data.serviceTabs : value;
  const automatic = sources.map((source) => ({
    title: source.slice(0, 10),
    source,
    icon: serviceIcon(source),
  }));
  const rows = configured ?? automatic;
  const next = sources.find((s) => !rows.some((x) => x.source === s));
  function patch(i: number, update: Partial<ServiceLabel>) {
    onChange(rows.map((x, j) => (i === j ? { ...x, ...update } : x)));
  }
  function move(i: number, d: number) {
    const copy = [...rows];
    [copy[i], copy[i + d]] = [copy[i + d], copy[i]];
    onChange(copy);
  }
  return (
    <fieldset className="grid gap-3 rounded-xl border bg-muted/30 p-3 min-w-0">
      <div className="flex justify-between items-center">
        <b>细分分类</b>
        <label className="flex gap-2 items-center text-xs">
          <input
            type="checkbox"
            checked={configured == null}
            onChange={(e) =>
              onChange(e.target.checked ? null : automatic.slice(0, 30))
            }
          />
          自动读取商品分类
        </label>
      </div>
      <small className="text-muted-foreground">
        「{category}
        」的金刚区和专栏共用此设置。推荐固定在首位，移除分类不会删除商品。
      </small>
      {configured == null && (
        <div className="flex gap-2 flex-wrap">
          {sources.map((s) => (
            <span
              className="rounded-md bg-background px-2 py-1 text-xs"
              key={s}
            >
              {s}
            </span>
          ))}
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => onChange(automatic.slice(0, 30))}
          >
            自定义分类
          </Button>
        </div>
      )}
      {configured != null && (
        <>
          <datalist id="service-sources">
            {sources.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          {rows.map((row, i) => {
            const Glyph = icons[row.icon][1];
            return (
              <div
                key={i}
                className="grid gap-2 bg-background rounded-lg border p-2"
              >
                <div className="flex items-center gap-1">
                  <span className="rounded-xl bg-orange-50 p-2 text-orange-600">
                    <Glyph size={19} />
                  </span>
                  <select
                    aria-label={"图标 " + (i + 1)}
                    className="flex-1 min-w-0"
                    value={row.icon}
                    onChange={(e) =>
                      patch(i, { icon: ServiceIcon.parse(e.target.value) })
                    }
                  >
                    {ServiceIcon.options.map((k) => (
                      <option key={k} value={k}>
                        {icons[k][0]}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={"上移 " + (i + 1)}
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={"下移 " + (i + 1)}
                    disabled={i === rows.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={"移除 " + (i + 1)}
                    onClick={() => onChange(rows.filter((_, j) => j !== i))}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label>
                    显示名称
                    <Input
                      required
                      maxLength={10}
                      value={row.title}
                      onChange={(e) => patch(i, { title: e.target.value })}
                    />
                  </label>
                  <label>
                    对应商品分类
                    <Input
                      required
                      list="service-sources"
                      maxLength={40}
                      value={row.source}
                      onChange={(e) => patch(i, { source: e.target.value })}
                    />
                  </label>
                </div>
                {row.source && !sources.includes(row.source.trim()) && (
                  <small className="text-amber-700">该分类暂无上架商品</small>
                )}
              </div>
            );
          })}
          {!ServiceTabs.safeParse(rows).success && (
            <small role="alert" className="text-red-600">
              请填齐名称和商品分类，两项均不能重复，名称不能为「推荐」。
            </small>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={rows.length >= 30}
            onClick={() =>
              onChange([
                ...rows,
                {
                  title: next?.slice(0, 10) ?? "",
                  source: next ?? "",
                  icon: serviceIcon(next ?? ""),
                },
              ])
            }
          >
            <Plus />
            添加细分分类
          </Button>
        </>
      )}
    </fieldset>
  );
}
