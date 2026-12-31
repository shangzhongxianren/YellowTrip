import { businessError } from "@yellow-trip/contract/schemas";
import { google, sendCode, verify, useSession } from "./api";
import { useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Destination } from "@yellow-trip/contract/schemas";
export function Login({ enter }: { enter: () => void }) {
  const [email, setEmail] = useState(""),
    [code, setCode] = useState(""),
    [sent, setSent] = useState(""),
    [time, setTime] = useState(0),
    [error, setError] = useState(useSession.getState().error ?? "");
  const [challenge, setChallenge] = useState("");
  const action = useMutation({
    mutationFn: (fn: () => Promise<void>) => fn(),
    onError: (e) => setError(e.message),
  });
  useEffect(() => {
    if (time) {
      const id = setTimeout(() => setTime(time - 1), 1000);
      return () => clearTimeout(id);
    }
  }, [time]);
  return (
    <main className="login grid grid-cols-1 min-h-screen bg-[#f5f4ee] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary border-r-2 border-ink lg:block">
        <div className="absolute left-[10%] top-[9%] z-10 flex items-center gap-3 text-2xl font-bold">
          <img alt="" width="44" src="/yellow-trip.svg" />
          Yellow Trip
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 640 680"
          preserveAspectRatio="none"
          className="absolute bottom-0 w-full max-h-[90%]"
        >
          <defs>
            <pattern
              id="stripes"
              width="16"
              height="16"
              patternUnits="userSpaceOnUse"
            >
              <path d="M0 0h7v16H0z" className="fill-ink" />
            </pattern>
          </defs>
          <circle cx="440" cy="278" r="142" className="fill-vermilion" />
          <path
            d="M-20 275Q130 28 430 102"
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray="10 10"
            fill="none"
          />
          <path
            transform="translate(437 104) rotate(13)"
            d="M0 -6H28L-2 -56H13L64 -6H94Q118 0 94 6H64L13 56H-2L28 6H0L-15 18H-24L-16 0L-24 -18H-15Z"
            className="fill-ink"
          />
          <path d="M0 268L412 680H0Z" className="fill-cobalt" />
          <path d="M80 680L380 316L640 610V680Z" fill="#fffaf0" />
          <path d="M380 316V680H80Z" fill="url(#stripes)" />
          <path
            d="M0 680V520A160 160 0 0 1 160 680Z"
            className="fill-vermilion"
          />
          <path
            d="M300 680A340 340 0 0 1 640 340V680Z"
            className="fill-cobalt"
          />
          <path d="M444 680A196 196 0 0 1 640 484V680Z" className="fill-ink" />
        </svg>
      </div>
      <div className="grid place-items-center p-5">
        <Card className="w-full max-w-[460px] gap-6 p-6 md:p-10 !shadow-[5px_5px_var(--color-ink)]">
          <div className="flex items-center gap-2 text-xl font-bold lg:hidden">
            <img alt="" width="34" src="/yellow-trip.svg" /> Yellow Trip
          </div>
          <div>
            <h1 className="text-3xl">登录管理后台</h1>
            <p className="mt-2 text-muted-foreground">
              使用管理员邮箱或 Google 账号继续
            </p>
          </div>
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (action.isPending) return;
              if (!challenge || sent !== email || !/^\d{6}$/.test(code))
                return setError(businessError("CODE_REQUIRED"));
              setError("");
              action.mutate(async () => {
                await verify(challenge, code);
                enter();
              });
            }}
          >
            <label>
              邮箱地址
              <Input
                className="mt-2"
                type="email"
                disabled={action.isPending}
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
              />
            </label>
            <label>
              邮箱验证码
              <div className="mt-2 flex gap-2">
                <Input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6 位验证码"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={action.isPending || (time > 0 && sent === email)}
                  onClick={() => {
                    if (
                      !Destination.safeParse({
                        channel: "email",
                        address: email,
                      }).success
                    )
                      return setError(businessError("EMAIL"));
                    setError("");
                    action.mutate(async () => {
                      const next = await sendCode(email);
                      setSent(email);
                      setChallenge(next.challengeId);
                      setCode("");
                      setTime(next.retryAfter);
                    });
                  }}
                >
                  {time && sent === email ? time + "s" : "获取验证码"}
                </Button>
              </div>
            </label>
            {error && (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            )}
            {sent && sent === email && (
              <p>验证码已发送，请检查收件箱和垃圾邮件。</p>
            )}
            <Button disabled={action.isPending} className="h-11 font-semibold">
              登录
            </Button>
          </form>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <hr className="flex-1" />或<hr className="flex-1" />
          </div>
          <Button
            className="h-11"
            variant="outline"
            disabled={action.isPending}
            onClick={() => action.mutate(google)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.76c-.99.66-2.25 1.05-3.72 1.05a6.61 6.61 0 0 1-6.17-4.56H2.14v2.84A11 11 0 0 0 12 23Z"
              />
              <path
                fill="#FBBC05"
                d="M5.83 14.07a6.64 6.64 0 0 1 0-4.14V7.09H2.14a11 11 0 0 0 0 9.82Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.86 6.09l3.69 2.84A6.61 6.61 0 0 1 12 5.37Z"
              />
            </svg>
            使用 Google 快速登录
          </Button>
          <small className="text-center">仅限已授权的管理员登录</small>
        </Card>
      </div>
    </main>
  );
}
