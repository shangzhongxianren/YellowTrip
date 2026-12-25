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
import { Card } from "@/components/ui/card";
import { useState } from "react";
const values = [
  34, 46, 42, 61, 53, 64, 88, 72, 54, 62, 50, 75, 68, 93, 73, 58, 75, 82, 70,
  66, 94, 80, 74, 92, 110, 94, 82, 101, 96, 124,
];
const categories = ["旅行攻略", "美食探店", "酒店住宿", "休闲娱乐", "其他"];
const colors = ["#ffcf16", "#5786f7", "#39c7a3", "#a184f8", "#e4e8ef"];
const metrics = ["活跃用户", "内容浏览量", "新增文章", "新增评论"];
const icons = [Users, Eye, FileText, MessageCircle];
export function Dashboard({ factor }: { factor: number }) {
  const [days, setDays] = useState(7),
    [metric, setMetric] = useState(0);
  const scale = (factor * days) / 7;
  const totals = [28436, 128594, 1862, 6348].map((n) => Math.round(n * scale));
  const data = values.slice(-days).map((v, i) => {
    const date = new Date();
    date.setDate(date.getDate() - days + i + 1);
    const unit = totals[metric] / days / 88;
    return {
      date: date.getMonth() + 1 + "/" + date.getDate(),
      本期: Math.round((metric ? v + ((i * metric) % 5) * 6 : v) * unit),
      上期: Math.round((v * 0.69 + Math.sin(i * 3.7) * 14 + 8) * unit),
    };
  });
  const parts = [38, 26, 18, 12, 6].map((value, i) => ({
    value,
    name: categories[i],
    fill: colors[i],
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
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metrics.map((name, i) => {
          const Icon = icons[i];
          const color = ["#5084f7", "#e9ac00", "#8965ef", "#17b08c"][i];
          return (
            <Card key={name} className="relative overflow-hidden">
              <div className="flex items-center gap-2 text-gray-600">
                <span
                  className="rounded-lg p-2"
                  style={{ background: color + "19", color }}
                >
                  <Icon size={18} />
                </span>
                {name}
              </div>
              <strong className="my-2 text-3xl tracking-tight">
                {totals[i].toLocaleString()}
              </strong>
              <div className="flex items-center gap-1 text-xs">
                <span
                  className={i === 2 ? "text-rose-500" : "text-emerald-600"}
                >
                  {i === 2 ? (
                    <ArrowDownRight size={15} />
                  ) : (
                    <ArrowUpRight size={15} />
                  )}
                  {[12.8, 18.6, 3.2, 8.5][i]}%
                </span>
                <small>较上期</small>
              </div>
              <div className="absolute right-4 bottom-5 hidden h-11 w-[32%] sm:block">
                <ResponsiveContainer>
                  <AreaChart
                    data={values
                      .slice(i * 3, i * 3 + 15)
                      .map((x) => ({ v: i === 2 ? 110 - x : x }))}
                  >
                    <defs>
                      <linearGradient id={"g" + i} x2="0" y2="1">
                        <stop stopColor={color} stopOpacity=".28" />
                        <stop offset="1" stopColor={color} stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={color}
                      strokeWidth={2}
                      fill={"url(#g" + i + ")"}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          );
        })}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.85fr_1fr]">
        <Card>
          <div className="flex items-center justify-between">
            <h2>数据趋势</h2>
            <select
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
          <div className="my-4 flex gap-5 text-xs text-gray-500">
            <span>
              <i style={{ background: "#ffcc00" }} />
              本期
            </span>
            <span>
              <i style={{ background: "#a9b5c7" }} />
              上期
            </span>
          </div>
          <div className="h-52">
            <ResponsiveContainer>
              <AreaChart data={data} margin={{ right: 18, top: 6 }}>
                <defs>
                  <linearGradient id="sun" x2="0" y2="1">
                    <stop stopColor="#ffda23" stopOpacity=".4" />
                    <stop offset="1" stopColor="#ffda23" stopOpacity=".02" />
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
                  stroke="#a9b5c7"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="本期"
                  stroke="#fac500"
                  strokeWidth={3}
                  dot={{ fill: "white", r: 3 }}
                  fill="url(#sun)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2>文章分类占比</h2>
          <div className="flex flex-1 items-center justify-evenly gap-3 py-6">
            <div className="relative aspect-square w-[51%] max-w-52">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={parts}
                    dataKey="value"
                    innerRadius="72%"
                    outerRadius="97%"
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={1}
                    cornerRadius={3}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <strong className="text-2xl">
                  {totals[2].toLocaleString()}
                </strong>
                <small>新增文章</small>
              </div>
            </div>
            <div className="grid flex-1 gap-5">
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
