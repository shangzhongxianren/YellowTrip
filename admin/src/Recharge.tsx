import { useState } from "react";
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
export const initial = [2860, 540, 1680, 320, 980];
const frozen = [144, 0, 120, 0, 50];
const amounts = [100, 300, 500, 1000, 3000, 5000];
export const useLedger = create<{
  entries: Entry[];
  credit: (e: Entry) => void;
}>((set) => ({
  entries: [],
  credit: (e) =>
    set((s) =>
      s.entries.some((row) => row.ref === e.ref)
        ? s
        : { entries: [e, ...s.entries] },
    ),
}));
export function Recharge({
  shop,
  choose,
}: {
  shop: number;
  choose: (i: number) => void;
}) {
  const { shops } = useDirectory();
  const { label } = useAreas();
  const { entries, credit } = useLedger();
  const [amount, setAmount] = useState(""),
    [ref, setRef] = useState(""),
    [memo, setMemo] = useState("");
  const [confirm, setConfirm] = useState(false),
    [success, setSuccess] = useState<Entry | null>(null);
  const rows = entries.filter((e) => e.shop === shop);
  const balance = rows[0]?.after ?? initial[shop] ?? 0;
  const today = new Date().toDateString();
  const todaySum = rows
    .filter((e) => e.date === today)
    .reduce((a, e) => a + e.amount, 0);
  const value = Number(amount);
  const normalized = ref.trim().toUpperCase();
  const error = !shops[shop].active
    ? "商户已停用，无法充值"
    : !/^\d+$/.test(amount) || value < 100 || value > 10000
      ? "请输入 100 至 10,000 元的整数金额"
      : value + todaySum > 20000
        ? "超出该商户今日 20,000 元充值限额"
        : !normalized
          ? "请填写收款凭证号"
          : entries.some((e) => e.ref === normalized)
            ? "该凭证已入账，请勿重复充值"
            : "";
  function submit() {
    if (error || !confirm) return;
    const now = new Date();
    const entry = {
      id: "RC" + now.getTime(),
      time: now.toLocaleString("zh-CN", { hour12: false }),
      date: now.toDateString(),
      shop,
      amount: value,
      after: balance + value,
      ref: normalized,
      memo: memo.trim(),
    };
    credit(entry);
    setConfirm(false);
    setSuccess(entry);
    setAmount("");
    setRef("");
    setMemo("");
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1>商户充值</h1>
        <small>管理员手动入账 · 仅本次演示有效</small>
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
                  {s.name}　·　M{1001 + i}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="mb-3">充值金额（人民币）</legend>
            <div className="grid grid-cols-3 gap-3">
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
          {(!shops[shop].active || amount || ref) && error && (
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
                    {label(shops[shop].region)} · M{1001 + shop}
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
                推广锁定　{money(frozen[shop] ?? 0)}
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
            请核对商户与收款凭证。确认后会更新本次演示的余额和流水。
          </DialogDescription>
          <b>
            {shops[shop].name} · M{1001 + shop}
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
            <Button disabled={!!error} onClick={submit}>
              确认入账 {money(value)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!success} onOpenChange={() => setSuccess(null)}>
        <DialogContent>
          <CircleCheck className="size-10 text-emerald-600" />
          <DialogTitle>演示充值成功</DialogTitle>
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
