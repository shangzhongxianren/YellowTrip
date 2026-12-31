import { businessError } from "@yellow-trip/contract/schemas";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AdminSnapshot, Promotion } from "@yellow-trip/contract/schemas";
import { creditMerchant, promote } from "./api";
import { create } from "zustand";
import {
  Wallet,
  CircleCheck,
  Store,
  ArrowRight,
  LockKeyhole,
  History,
  Plus,
  ReceiptText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useDirectory, useAreas } from "./directory";
type Entry = {
  id: string;
  shop: number;
  amount: number;
  after: number;
  ref: string;
  memo: string;
  time: string;
  date: string;
};
export const money = (n: number) =>
  "¥" +
  n.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const amounts = [100, 300, 500, 1000, 3000, 5000];
export const useLedger = create<{
  entries: Entry[];
}>(() => ({ entries: [] }));
export function Recharge({
  data,
  shop,
  choose,
}: {
  data: AdminSnapshot;
  shop: number;
  choose: (i: number) => void;
}) {
  const { shops } = useDirectory();
  const { label } = useAreas();
  const { entries } = useLedger();
  const [amount, setAmount] = useState(""),
    [ref, setRef] = useState(""),
    [memo, setMemo] = useState("");
  const [confirm, setConfirm] = useState(false),
    [success, setSuccess] = useState<Pick<Entry, "id" | "amount"> | null>(null);
  const rows = entries.filter((e) => e.shop === shop);
  const balance = (shops[shop]?.balanceMinor ?? 0) / 100;
  const today = new Date().toDateString();
  const todaySum = rows
    .filter((e) => e.date === today)
    .reduce((a, e) => a + e.amount, 0);
  const value = Number(amount);
  const normalized = ref.trim().toUpperCase();
  const error = !shops[shop]?.active
    ? businessError("SHOP_INACTIVE")
    : !/^\d+$/.test(amount) || value < 100 || value > 10000
      ? businessError("AMOUNT")
      : value + todaySum > 20000
        ? businessError("DAILY_LIMIT")
        : !normalized
          ? businessError("RECEIPT")
          : entries.some((e) => e.ref === normalized)
            ? businessError("DUPLICATE_RECEIPT")
            : "";
  const cache = useQueryClient();
  const payment = useMutation({
    mutationFn: () =>
      creditMerchant({
        shopId: shops[shop].id!,
        ref: normalized,
        memo: memo.trim(),
        amountMinor: value * 100,
      }),
    onSuccess: async (r) => {
      setSuccess({ id: r.id, amount: r.amountMinor / 100 });
      setConfirm(false);
      setAmount("");
      setRef("");
      setMemo("");
      await cache.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  if (!shops[shop]) return <Card>请先添加商户</Card>;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1>商户充值</h1>
        <small>管理员手动入账 · 仅限已核实收款</small>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
        <Card className="!gap-5 lg:!p-7">
          <h2>手动充值</h2>
          <label className="grid gap-2">
            选择商户
            <select
              className="h-11"
              value={shop}
              onChange={(e) => choose(+e.target.value)}
            >
              {shops.map((s, i) => (
                <option key={i} value={i}>
                  {s.name}　·　ID {s.id}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="mb-3">充值金额（人民币）</legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {amounts.map((n) => (
                <Button
                  className={
                    "h-12 text-base " +
                    (value === n
                      ? "border-amber-400 bg-amber-50 ring-1 ring-amber-400 hover:bg-amber-100"
                      : "")
                  }
                  variant="outline"
                  aria-pressed={value === n}
                  key={n}
                  onClick={() => setAmount(String(n))}
                >
                  ¥{n.toLocaleString()}
                </Button>
              ))}
            </div>
            <div className="relative mt-3">
              <span className="absolute left-4 top-3 font-bold">¥</span>
              <Input
                className="h-11 pl-9"
                aria-label="自定义充值金额"
                placeholder="自定义金额，100 至 10,000 元"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </fieldset>
          <label className="grid gap-2">
            收款凭证号
            <Input
              className="h-11"
              maxLength={60}
              placeholder="填写唯一的线下收款流水号"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
            />
          </label>
          <label className="grid gap-2">
            备注（选填）
            <Input
              className="h-11"
              maxLength={100}
              placeholder="例如：门店推广预付款"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </label>
          {(!shops[shop]?.active || amount || ref) && error && (
            <p className="text-red-600" role="alert">
              {error}
            </p>
          )}
        </Card>
        <div className="grid gap-5">
          <Card className="!gap-5 lg:!p-7">
            <h2>商户账户</h2>
            <div className="flex items-center gap-3">
              <Store className="size-11 rounded-xl bg-amber-100 p-2.5" />
              <div>
                <b>{shops[shop].name}</b>
                <p>
                  <small>
                    {label(shops[shop].region)} · ID {shops[shop].id}
                  </small>
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-[#1c2432] p-5 text-white">
              <div className="flex items-center gap-2 text-slate-300">
                <Wallet size={16} />
                可用余额
              </div>
              <strong className="my-2 block text-3xl tabular-nums">
                {money(balance)}
              </strong>
              <span className="text-xs text-slate-300">
                推广锁定　{money((shops[shop]?.lockedMinor ?? 0) / 100)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              今日已充值<b>{money(todaySum)}</b>
            </div>
            <div className="flex justify-between">
              本次充值
              <b className="text-emerald-700">
                +{" "}
                {money(
                  Number.isInteger(value) && value >= 100 && value <= 10000
                    ? value
                    : 0,
                )}
              </b>
            </div>
            <div className="flex items-center justify-between border-t pt-4">
              充值后可用余额
              <b className="text-xl">
                {Number.isInteger(value) && value >= 100 && value <= 10000
                  ? money(balance + value)
                  : "—"}
              </b>
            </div>
            <Button
              className="h-11"
              disabled={!!error}
              onClick={() => setConfirm(true)}
            >
              <Plus />
              核对充值信息
            </Button>
            <small className="flex items-center justify-center gap-2">
              <LockKeyhole size={13} />
              仅模拟入账，不发起真实支付
            </small>
          </Card>
        </div>
      </div>
      <CampaignForm key={shops[shop].id} data={data} shopId={shops[shop].id!} />
      <Card className="!p-0 overflow-hidden">
        <h2 className="flex items-center gap-2 p-5">
          <History size={18} />
          充值记录 <small>当前商户</small>
        </h2>
        {rows.length ? (
          <div className="overflow-auto">
            <table>
              <thead>
                <tr>
                  {[
                    "入账时间 / 单号",
                    "充值金额",
                    "入账后余额",
                    "收款凭证号",
                    "备注",
                    "操作人",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.time}
                      <br />
                      <small>{r.id}</small>
                    </td>
                    <td className="font-semibold text-emerald-700">
                      +{money(r.amount)}
                    </td>
                    <td>{money(r.after)}</td>
                    <td>{r.ref}</td>
                    <td>{r.memo || "—"}</td>
                    <td>管理员</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid justify-items-center gap-2 border-t py-8 text-slate-400">
            <ReceiptText />
            该商户暂无手动充值记录
          </div>
        )}
      </Card>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>确认手动充值</DialogTitle>
          <DialogDescription>
            请核对商户与收款凭证。确认后会更新商户余额并生成不可重复的流水。
          </DialogDescription>
          <b>
            {shops[shop].name} · ID {shops[shop].id}
          </b>
          <p className="break-all">凭证号　{normalized}</p>
          {memo && <p className="break-all">备注　{memo}</p>}
          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-4">
            {money(balance)}
            <ArrowRight size={16} />
            <b>{money(balance + value)}</b>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              返回修改
            </Button>
            {payment.error && <p role="alert">{payment.error.message}</p>}
            <Button
              disabled={!!error || payment.isPending}
              onClick={() => payment.mutate()}
            >
              确认入账 {money(value)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!success} onOpenChange={() => setSuccess(null)}>
        <DialogContent>
          <CircleCheck className="size-10 text-emerald-600" />
          <DialogTitle>充值成功</DialogTitle>
          <DialogDescription>
            {shops[shop].name} · {success?.id}
          </DialogDescription>
          <b className="text-2xl">+{money(success?.amount ?? 0)}</b>当前可用余额{" "}
          {money(balance)}
          <Button onClick={() => setSuccess(null)}>完成</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CampaignForm({
  data,
  shopId,
}: {
  data: AdminSnapshot;
  shopId: string;
}) {
  const articles = data.articles.filter(
    (a) => a.shopId === shopId && a.publishedAt,
  );
  const [postId, select] = useState(articles[0]?.id ?? "");
  const regions = useAreas().query.data ?? [];
  const cities = new Map(
    regions.map((r) => [r.cityId, r.country + " · " + r.city]),
  );
  const [targetCityId, setTarget] = useState("");
  const [mode, change] = useState<Promotion["mode"]>("time");
  const [tier, setTier] = useState<Promotion["tier"]>("basic");
  const [quantity, setQuantity] = useState(24);
  const [approved, setApproved] = useState(false);
  const [id, newId] = useState(() => crypto.randomUUID());
  const cache = useQueryClient();
  const timed = mode === "time";
  const cost =
    quantity *
    (timed
      ? { basic: 300, priority: 600, premium: 1200 }
      : { basic: 2, priority: 5, premium: 10 })[tier];
  const submit = useMutation({
    mutationFn: () =>
      promote({
        id,
        shopId,
        postId,
        mode,
        tier,
        quantity,
        targetCityId: targetCityId || undefined,
      }),
    onSuccess: async () => {
      setApproved(false);
      newId(crypto.randomUUID());
      await cache.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  return (
    <Card>
      <h2>文章推广</h2>
      {articles.length ? (
        <fieldset
          disabled={submit.isPending}
          className="grid gap-4"
          onChange={() => setApproved(false)}
        >
          <div className="grid md:grid-cols-5 gap-3">
            <select
              aria-label="推广文章"
              value={postId}
              onChange={(e) => {
                select(e.target.value);
                setTarget("");
              }}
            >
              {articles.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
            <select
              aria-label="投放城市"
              value={targetCityId}
              onChange={(e) => setTarget(e.target.value)}
            >
              <option value="">文章所在城市</option>
              {Array.from(cities, ([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="计费方式"
              value={mode}
              onChange={(e) => {
                change(e.target.value as Promotion["mode"]);
                setQuantity(timed ? 1000 : 24);
              }}
            >
              <option value="time">按时长</option>
              <option value="impression">按有效曝光</option>
            </select>
            <select
              aria-label="推广档位"
              value={tier}
              onChange={(e) => setTier(e.target.value as Promotion["tier"])}
            >
              <option value="basic">基础</option>
              <option value="priority">优先</option>
              <option value="premium">强推</option>
            </select>
            <select
              aria-label="购买数量"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            >
              {(timed ? [6, 24, 72, 168] : [1000, 5000, 10000, 50000]).map(
                (n) => (
                  <option key={n} value={n}>
                    {n}
                    {timed ? " 小时" : " 次"}
                  </option>
                ),
              )}
            </select>
          </div>
          <small>
            仅在投放城市加 {{ basic: 36, priority: 48, premium: 60 }[tier]}{" "}
            分，新文章可直接投放。其他城市仅自然展示。未消耗额度 30 天后释放。
          </small>
          <div>
            <label>
              <input
                type="checkbox"
                checked={approved}
                onChange={(e) => {
                  e.stopPropagation();
                  setApproved(e.target.checked);
                }}
              />{" "}
              已核实商户授权并审核投放内容
            </label>
          </div>
          <Button
            disabled={!approved || !postId}
            onClick={() => submit.mutate()}
          >
            确认投放并锁定 {money(cost / 100)}
          </Button>
          {submit.error && <p role="alert">{submit.error.message}</p>}
        </fieldset>
      ) : (
        <p>请先发布关联此商户的文章。</p>
      )}
      {data.campaigns
        .filter((c) => c.shopId === shopId)
        .map((c) => (
          <div key={c.id}>
            {articles.find((a) => a.id === c.postId)?.title} ·{" "}
            {cities.get(c.targetCityId ?? "") ?? c.targetCityId} ·{" "}
            {c.status === "active" ? "投放中" : "已结束"} · 剩余 {c.remaining}
            {c.mode === "time" ? " 分钟" : " 次"} · 锁定{" "}
            {money(c.lockedMinor / 100)} · 已用{" "}
            {c.quantity * (c.mode === "time" ? 60 : 1) - c.remaining}
            {c.mode === "time" ? " 分钟" : " 次"} · 消耗{" "}
            {money(
              ((c.quantity * (c.mode === "time" ? 60 : 1) - c.remaining) *
                c.unitMinor) /
                100,
            )}
          </div>
        ))}
    </Card>
  );
}
