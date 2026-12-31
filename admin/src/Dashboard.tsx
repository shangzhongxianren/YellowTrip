import {
  Users,
  Eye,
  FileText,
  MessageCircle,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  ChevronDown,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import type { AdminSnapshot } from "@yellow-trip/contract/schemas";
const colors = ["#ffbf17", "#7363ec", "#12b59b", "#ff7866", "#5094f6"];
const metrics = ["活跃用户人次", "内容浏览量", "新增文章", "新增评论"];
const icons = [Users, Eye, FileText, MessageCircle];
export function Dashboard({ dataSet }: { dataSet?: AdminSnapshot }) {
  const pending = !dataSet;
  const {
    metrics: series,
    articles,
    shops,
  } = dataSet ?? { metrics: [], articles: [], shops: [] };
  const [days, setDays] = useState(7),
    [metric, setMetric] = useState(0);
  const recent = series.slice(-days),
    prior = series.slice(-days * 2, -days);
  const keys = ["active", "views", "posts", "comments"] as const;
  const totals = keys.map((k) => recent.reduce((a, b) => a + b[k], 0));
  const previous = keys.map((k) => prior.reduce((a, b) => a + b[k], 0));
  const data = recent.map((r, i) => ({
    date: r.date.slice(5),
    本期: r[keys[metric]],
    上期: prior[i]?.[keys[metric]] ?? 0,
  }));
  const counts = new Map<string, number>();
  for (const article of articles) {
    if (
      !article.publishedAt ||
      new Date(Date.parse(article.publishedAt) + 28800000)
        .toISOString()
        .slice(0, 10) < (recent[0]?.date ?? "")
    )
      continue;
    const name = shops.find((x) => x.id === article.shopId)?.category ?? "其他";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const parts = Array.from(counts, ([name, n], i) => ({
    name,
    value: Math.round((100 * n) / Math.max(1, totals[2])),
    fill: colors[i % colors.length],
  }));
  return (
    <>
      <div className="flex items-center justify-between">
        <h1>数据概览</h1>
        <label className="relative flex items-center">
          <CalendarDays
            className="absolute left-3 pointer-events-none"
            size={16}
          />
          <select
            disabled={pending}
            aria-label="统计周期"
            className="appearance-none pl-9 pr-9"
            value={days}
            onChange={(e) => setDays(+e.target.value)}
          >
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                近 {n} 天
              </option>
            ))}
          </select>
          <ChevronDown
            className="absolute right-3 pointer-events-none"
            size={14}
          />
        </label>
      </div>
      <div className="metrics grid grid-cols-2 lg:grid-cols-4">
        {metrics.map((name, i) => {
          const Icon = icons[i];
          const color = colors[i];
          return (
            <Card key={name} className="relative gap-0 overflow-hidden">
              <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                <span
                  className="rounded-md p-1 sm:p-2"
                  style={{
                    background: i === 0 ? "#ffffffa8" : color + "20",
                    color: ["#875500", "#6047d6", "#007e70", "#c43c32"][i],
                  }}
                >
                  <Icon size={18} />
                </span>
                {name}
              </div>
              <strong className="my-2 text-2xl sm:text-3xl tracking-tight break-all">
                {pending ? (
                  <Skeleton className="h-9 w-20" />
                ) : (
                  totals[i].toLocaleString()
                )}
              </strong>
              {pending ? (
                <Skeleton className="h-[18px] w-24" />
              ) : (
                <div className="flex flex-wrap min-h-[18px] items-center gap-1 text-xs">
                  <span
                    className={
                      totals[i] < previous[i]
                        ? "text-rose-700"
                        : "text-emerald-700"
                    }
                  >
                    {totals[i] < previous[i] ? (
                      <ArrowDownRight size={15} />
                    ) : (
                      <ArrowUpRight size={15} />
                    )}
                    {previous[i]
                      ? Math.abs(
                          (100 * (totals[i] - previous[i])) / previous[i],
                        ).toFixed(1) + "%"
                      : "—"}
                  </span>
                  <small>较上期</small>
                </div>
              )}
              <div className="absolute right-4 bottom-5 hidden h-11 w-[28%] xl:block">
                {pending ? (
                  <Skeleton className="h-full w-full rounded-lg" />
                ) : (
                  <ResponsiveContainer>
                    <AreaChart data={recent.map((r) => ({ v: r[keys[i]] }))}>
                      <defs>
                        <linearGradient id={"g" + i} x2="0" y2="1">
                          <stop stopColor={color} stopOpacity=".28" />
                          <stop offset="1" stopColor={color} stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="v"
                        stroke={i === 0 ? "#bd7d00" : color}
                        strokeWidth={2}
                        fill={"url(#g" + i + ")"}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      <div className="charts grid xl:grid-cols-[1.65fr_1fr]">
        <Card>
          <div className="flex items-center justify-between">
            <h2>数据趋势</h2>
            <select
              disabled={pending}
              aria-label="趋势指标"
              value={metric}
              onChange={(e) => setMetric(+e.target.value)}
            >
              {metrics.map((m, i) => (
                <option value={i} key={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-5 text-xs text-gray-500">
            <span>
              <i style={{ background: "#ec9b00" }} />
              本期
            </span>
            <span>
              <i style={{ background: "#9083da" }} />
              上期
            </span>
          </div>
          <div className="h-52 min-w-0">
            {pending ? (
              <div className="grid h-full grid-rows-5 px-2" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="w-7 h-2" />
                    <Skeleton className="flex-1 h-px" />
                  </div>
                ))}
              </div>
            ) : (
              <ResponsiveContainer>
                <AreaChart data={data} margin={{ right: 18, top: 6 }}>
                  <defs>
                    <linearGradient id="sun" x2="0" y2="1">
                      <stop stopColor="#ec9b00" stopOpacity=".27" />
                      <stop offset="1" stopColor="#ec9b00" stopOpacity=".02" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="4 4"
                    stroke="#e6e9ef"
                  />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    dy={8}
                    minTickGap={20}
                  />
                  <YAxis width={46} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="上期"
                    stroke="#9083da"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="本期"
                    stroke="#ec9b00"
                    strokeWidth={3}
                    dot={{ fill: "white", r: 3 }}
                    fill="url(#sun)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
        <Card>
          <h2>文章分类占比</h2>
          <div className="flex flex-1 flex-col sm:flex-row items-center justify-evenly gap-4 py-3">
            <div className="relative aspect-square w-44 sm:w-[50%] max-w-52">
              {pending ? (
                <Skeleton className="absolute inset-[2%] rounded-full [mask-image:radial-gradient(closest-side,transparent_73%,black_74%)]" />
              ) : (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={parts}
                      dataKey="value"
                      innerRadius="72%"
                      outerRadius="97%"
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={2}
                      cornerRadius={5}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <strong className="min-w-10 text-center text-2xl">
                  {pending ? (
                    <Skeleton className="h-8 w-10" />
                  ) : (
                    totals[2].toLocaleString()
                  )}
                </strong>
                <small>新增文章</small>
              </div>
            </div>
            <div className="flex flex-col w-full sm:flex-1 gap-4 max-h-52 overflow-auto [&>*:first-child]:mt-auto [&>*:last-child]:mb-auto">
              {pending &&
                [1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex gap-2 items-center h-5">
                    <Skeleton className="size-2.5 rounded-full" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="ml-auto h-3 w-6" />
                  </div>
                ))}
              {parts.map((p) => (
                <div
                  className="flex items-center justify-between gap-2 whitespace-nowrap text-[13px]"
                  key={p.name}
                >
                  <span>
                    <i style={{ background: p.fill }} />
                    {p.name}
                  </span>
                  <b>{p.value}%</b>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
