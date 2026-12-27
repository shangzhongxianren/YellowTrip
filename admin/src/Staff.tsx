import { SkeletonRows } from "./ListSkeleton";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, UserPlus } from "lucide-react";
import { StaffInput, type Staff } from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { loadStaff, saveStaff } from "./api";

export const roles = {
  support: "客服",
  merchant: "商家",
  super_admin: "超级管理员",
  admin: "管理员",
  reviewer: "审核人员",
};
const blank = { name: "", email: "", role: "support", enabled: true } as const;
export function StaffPage({
  shops,
  manage,
}: {
  manage: boolean;
  shops: { id: string; name: string }[];
}) {
  const cache = useQueryClient();
  const list = useQuery({
    queryKey: ["staff"],
    queryFn: loadStaff,
    retry: false,
  });
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ReturnType<typeof StaffInput.parse>>(blank);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("");
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = StaffInput.safeParse({
        ...form,
        email: form.email.trim(),
      });
      if (form.role === "merchant" && !form.shopId)
        throw Error("请选择所属店铺");
      if (!parsed.success) throw Error("请填写姓名和有效的邮箱地址");
      return saveStaff(parsed.data, editing);
    },
    onSuccess: async () => {
      setNotice(
        editing ? "人员信息已更新" : "已添加人员，对方可用指定邮箱登录",
      );
      setForm(blank);
      setEditing(false);
      setFilter("");
      await Promise.all(
        ["staff", "admin"].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  function choose(person?: Staff) {
    mutation.reset();
    setNotice("");
    setEditing(!!person);
    setForm(
      person
        ? {
            name: person.name,
            email: person.email,
            role: person.role,
            shopId: person.shopId,
            enabled: person.enabled,
          }
        : blank,
    );
  }
  const rows = list.data?.filter((m) =>
    (m.name + " " + m.email)
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  return (
    <>
      <div>
        <h1>管理员管理</h1>
        <small>仅超级管理员可以添加人员、调整角色或停用后台权限。</small>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0 overflow-hidden !p-0">
          <div className="flex items-center justify-between gap-3 px-5 pt-5">
            <h2 className="shrink-0">
              后台人员{list.data && " · " + list.data.length}
            </h2>
            <Input
              className="max-w-56"
              placeholder="搜索姓名或邮箱"
              aria-label="搜索姓名或邮箱"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="overflow-x-auto">
            <table aria-busy={list.isPending} aria-label="后台人员列表">
              <thead>
                <tr>
                  <th>姓名与邮箱</th>
                  <th>角色</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {list.isPending && <SkeletonRows columns={4} />}
                {rows?.map((m) => (
                  <tr
                    key={m.email}
                    className={
                      editing && form.email === m.email ? "bg-amber-50" : ""
                    }
                  >
                    <td>
                      <b>{m.name}</b>
                      <small className="block">{m.email}</small>
                    </td>
                    <td>
                      {roles[m.role]}{" "}
                      {shops.find((s) => s.id === m.shopId)?.name}
                    </td>
                    <td>
                      <span
                        className={
                          "badge " +
                          (!m.enabled
                            ? "bg-gray-100"
                            : m.claimed
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800")
                        }
                      >
                        {!m.enabled
                          ? "已停用"
                          : m.claimed
                            ? "已启用"
                            : "待首次登录"}
                      </span>
                    </td>
                    <td>
                      {(manage ? m.subjectIsSelf : m.role === "super_admin") ? (
                        <small className="inline-flex gap-1">
                          <ShieldCheck size={16} />
                          受保护
                        </small>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={mutation.isPending}
                          onClick={() => choose(m)}
                        >
                          编辑
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.isError ? (
              <p role="alert" className="p-5">
                {list.error.message}{" "}
                <Button onClick={() => list.refetch()}>重试</Button>
              </p>
            ) : (
              list.isSuccess &&
              !rows?.length && <p className="p-6 text-center">没有匹配的人员</p>
            )}
          </div>
        </Card>
        {manage || editing ? (
          <Card>
            <h2 className="flex items-center gap-2">
              <UserPlus size={19} />
              {editing ? "编辑人员" : "添加人员"}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutation.mutate();
              }}
            >
              <fieldset className="grid gap-4" disabled={mutation.isPending}>
                <label className="grid gap-2">
                  姓名
                  <Input
                    required
                    maxLength={20}
                    placeholder="填写后台显示名称"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>
                <label className="grid gap-2">
                  登录邮箱
                  <Input
                    required
                    type="email"
                    maxLength={254}
                    disabled={editing}
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                  />
                </label>
                <label className="grid gap-2">
                  角色
                  <select
                    disabled={!manage}
                    value={form.role}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        role: e.target.value as Staff["role"],
                        shopId: null,
                      })
                    }
                  >
                    <option value="support">客服</option>
                    <option value="merchant">商家</option>
                    <option value="super_admin">超级管理员</option>
                    {form.role === "reviewer" && (
                      <option value="reviewer">审核人员</option>
                    )}
                    <option value="admin">管理员</option>
                  </select>
                </label>
                {form.role === "merchant" && (
                  <label className="grid gap-2">
                    所属店铺
                    <select
                      required
                      disabled={!manage}
                      value={form.shopId ?? ""}
                      onChange={(e) =>
                        setForm({ ...form, shopId: e.target.value })
                      }
                    >
                      <option value="">请选择店铺</option>
                      {shops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.id}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <small>
                  {form.role === "support"
                    ? "接待所有店铺的咨询。"
                    : form.role === "merchant"
                      ? "仅接待和装修所选店铺。"
                      : form.role === "super_admin"
                        ? "拥有全部权限，包括授予后台角色。"
                        : form.role === "admin"
                          ? "可发布文章、管理用户和商户、操作充值与投放。"
                          : "仅可查看文章和草稿，无法编辑、发布或查看财务数据。"}
                </small>
                {editing ? (
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      disabled={!manage}
                      checked={form.enabled}
                      onChange={(e) =>
                        setForm({ ...form, enabled: e.target.checked })
                      }
                    />
                    启用后台访问
                  </label>
                ) : (
                  <small>
                    添加后可用该邮箱的验证码或同邮箱 Google
                    账号登录。不会自动发送邮件。
                  </small>
                )}
                {mutation.isError && (
                  <p role="alert" className="text-red-600">
                    {mutation.error.message}
                  </p>
                )}
                {notice && (
                  <p role="status" className="text-emerald-700">
                    {notice}
                  </p>
                )}
                <div className="flex gap-2">
                  {editing && (
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => choose()}
                    >
                      取消
                    </Button>
                  )}
                  <Button className="flex-1" type="submit">
                    {mutation.isPending
                      ? "保存中…"
                      : editing
                        ? "保存修改"
                        : "添加人员"}
                  </Button>
                </div>
              </fieldset>
            </form>
          </Card>
        ) : (
          <Card>{notice || "选择人员可修改显示姓名"}</Card>
        )}
      </div>
    </>
  );
}
