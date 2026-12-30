import { QueryClient } from "@tanstack/react-query";
import createClient from "openapi-fetch";
import type { paths } from "@yellow-trip/contract/public";
import * as S from "@yellow-trip/contract/schemas";
import { create } from "zustand";

export const origin =
  import.meta.env?.VITE_API_ORIGIN ||
  "https://yellow-trip-api-dev.seasplayoffical.workers.dev";
export const queryClient = new QueryClient();
export const client = createClient<paths>({ baseUrl: origin });
export const useSession = create<{
  session?: S.AuthSession;
  restoring: boolean;
  permissionRevision?: number;
  retryRestore?: boolean;
  error?: string;
}>(() => ({ restoring: true }));
const sessionKey = "trip.admin.session:" + origin;
const credentials = S.Session.pick({
  userId: true,
  token: true,
  expiresAt: true,
});
function remember(value?: ReturnType<typeof credentials.parse>) {
  try {
    if (value)
      localStorage.setItem(
        sessionKey,
        JSON.stringify(credentials.parse(value)),
      );
    else localStorage.removeItem(sessionKey);
    sessionStorage.removeItem(sessionKey);
  } catch {
    // Storage may be blocked in private browsing. In-memory login still works.
  }
}
function savedSession() {
  try {
    const parsed = credentials.safeParse(
      JSON.parse(
        localStorage.getItem(sessionKey) ??
          sessionStorage.getItem(sessionKey) ??
          "null",
      ),
    );
    if (parsed.success && parsed.data.expiresAt > Date.now())
      return parsed.data;
  } catch {
    // Discard corrupted or inaccessible session data.
  }
  remember();
}
let timer: number | undefined;
let nextTouch = 0,
  renewing: string | undefined;
function schedule(session: S.AuthSession) {
  window.clearTimeout(timer);
  timer = window.setTimeout(
    () => {
      if (useSession.getState().session?.token === session.token) logout();
    },
    Math.max(0, session.expiresAt - Date.now()),
  );
  nextTouch = Date.now() + 3600000;
}
async function renew(force = false) {
  const current = useSession.getState().session;
  if (!current) return;
  if (current.expiresAt <= Date.now()) {
    logout();
    return;
  }
  if (
    !current.token.startsWith("yt1_") ||
    renewing === current.token ||
    (!force && Date.now() < nextTouch)
  )
    return;
  renewing = current.token;
  nextTouch = Date.now() + 60000;
  try {
    const { data, response } = await client.POST("/api/v1/auth/renew", {
      signal: AbortSignal.timeout(15000),
    });
    if (useSession.getState().session?.token !== current.token) return;
    if ([401, 403].includes(response.status)) {
      logout();
      return;
    }
    const result = S.Renewal.safeParse(data);
    if (result.success && result.data.expiresAt > current.expiresAt) {
      const session = { ...current, ...result.data };
      remember(session);
      schedule(session);
      useSession.setState({ session });
    }
  } catch {
    // A transient failure must not discard an otherwise valid login.
  } finally {
    if (renewing === current.token) renewing = undefined;
  }
}
if (
  typeof window !== "undefined" &&
  typeof window.addEventListener === "function"
) {
  for (const event of ["pointerdown", "keydown"])
    window.addEventListener(event, () => void renew(), { passive: true });
  window.addEventListener("focus", () => void renew(true));
  window.addEventListener("storage", (e) => {
    if (e.key !== sessionKey) return;
    const current = useSession.getState().session;
    if (!current) return;
    const stored = savedSession();
    if (stored?.token !== current.token) {
      window.clearTimeout(timer);
      queryClient.clear();
      useSession.setState({ session: undefined, restoring: false });
    } else if (stored.expiresAt > current.expiresAt) {
      const session = { ...current, ...stored };
      schedule(session);
      useSession.setState({ session });
    }
  });
}
export function logout() {
  const session = useSession.getState().session;
  window.clearTimeout(timer);
  remember();
  queryClient.clear();
  useSession.setState({
    session: undefined,
    restoring: false,
    retryRestore: false,
    error: undefined,
  });
  if (session)
    void client
      .POST("/api/v1/auth/logout", {
        headers: { Authorization: "Bearer " + session.token },
      })
      .catch(() => {});
}
client.use({
  onRequest({ request }) {
    const token = useSession.getState().session?.token;
    if (token && !request.headers.has("Authorization"))
      request.headers.set("Authorization", "Bearer " + token);
  },
  onResponse({ response, request }) {
    if (
      (response.status === 401 || response.status === 403) &&
      !request.url.includes("/auth/") &&
      request.headers.get("Authorization") ===
        "Bearer " + useSession.getState().session?.token
    ) {
      if (
        response.status === 401 ||
        new URL(request.url).pathname === "/api/v1/admin/data"
      )
        logout();
      else
        useSession.setState((s) => ({
          permissionRevision: (s.permissionRevision ?? 0) + 1,
        }));
    }
  },
});
export async function parse<T>(
  call: Promise<{ data?: unknown; error?: unknown }>,
  schema: { parse: (value: unknown) => T },
) {
  const { data, error } = await call.catch(() => {
    throw Error(S.businessError("NETWORK"));
  });
  if (error)
    throw Error(
      S.businessError(S.ApiError.safeParse(error).data?.code ?? "UNAVAILABLE"),
    );
  return schema.parse(data);
}
export async function regions({ signal }: { signal: AbortSignal }) {
  return (await parse(client.GET("/api/v1/regions", { signal }), S.Regions))
    .items;
}
export async function sendCode(email: string) {
  return parse(
    client.POST("/api/v1/auth/code", {
      body: { channel: "email", address: email.trim() },
    }),
    S.Challenge,
  );
}
async function authorize(
  result:
    | ReturnType<typeof S.Verification.parse>
    | ReturnType<typeof credentials.parse>,
) {
  if ("ticket" in result) throw Error(S.businessError("ADMIN_ONLY"));
  remember(result);
  const response = await client
    .GET("/api/v1/admin/data", {
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: "Bearer " + result.token },
    })
    .catch(() => {
      throw Error(S.businessError("NETWORK"));
    });
  if ([401, 403].includes(response.response.status)) remember();
  const snapshot = await parse(Promise.resolve(response), S.AdminData);
  const me =
    snapshot.identity ??
    (await parse(
      client.GET("/api/v1/auth/me", {
        headers: { Authorization: "Bearer " + result.token },
      }),
      S.Identity,
    ));
  if (
    (!me.admin && snapshot.operator.role !== "merchant") ||
    me.userId !== result.userId ||
    result.expiresAt <= Date.now()
  ) {
    remember();
    throw Error(S.businessError("ADMIN_ONLY"));
  }
  const session = S.Session.parse({ ...result, ...me });
  window.clearTimeout(timer);
  queryClient.setQueryData(["admin", session.userId], snapshot);
  useSession.setState({ session, restoring: false, error: undefined });
  schedule(session);
}
export async function verify(challengeId: string, code: string) {
  await authorize(
    await parse(
      client.POST("/api/v1/auth/verify", {
        body: { client: "admin", challengeId, code },
      }),
      S.Verification,
    ),
  );
}
export async function google() {
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const challenge = btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(verifier),
        ),
      ),
    ),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const { url } = await parse(
    client.POST("/api/v1/auth/google", {
      body: { client: "admin", challenge },
    }),
    S.GoogleUrl,
  );
  sessionStorage.setItem("trip.return", location.pathname);
  sessionStorage.setItem("trip.google", verifier);
  location.assign(url);
}
export async function restore() {
  useSession.setState({
    restoring: true,
    retryRestore: false,
    error: undefined,
  });
  try {
    const params = new URLSearchParams(location.search);
    const code = params.get("code"),
      verifier = sessionStorage.getItem("trip.google");
    const target = sessionStorage.getItem("trip.return");
    sessionStorage.removeItem("trip.return");
    if (code || params.has("error"))
      history.replaceState(
        null,
        "",
        target && /^\/[a-zA-Z0-9/_-]+$/.test(target)
          ? target
          : location.pathname,
      );
    sessionStorage.removeItem("trip.google");
    if (params.has("error")) throw Error(S.businessError("GOOGLE"));
    if (!code) {
      const cached = savedSession();
      if (cached) {
        await authorize(cached);
        await renew(true);
      }
      return;
    }
    if (!verifier) throw Error(S.businessError("GOOGLE"));
    await authorize(
      await parse(
        client.POST("/api/v1/auth/google/exchange", {
          body: { client: "admin", code, verifier },
        }),
        S.Verification,
      ),
    );
  } catch (e) {
    useSession.setState({
      retryRestore: !!savedSession(),
      error: e instanceof Error ? e.message : "登录失败",
    });
  } finally {
    useSession.setState({ restoring: false });
  }
}
void restore();

export const loadAdmin = () =>
  parse(client.GET("/api/v1/admin/data"), S.AdminData);
export const loadLanguages = () =>
  parse(client.GET("/api/v1/admin/languages"), S.Languages);
export const changeLanguage = ({
  code,
  remove,
}: {
  code: string;
  remove: boolean;
}) =>
  parse(
    remove
      ? client.DELETE("/api/v1/admin/languages", {
          params: { query: { code } },
        })
      : client.POST("/api/v1/admin/languages", { body: { code } }),
    S.Success,
  );
export const translatePlace = (name: string, code: string) =>
  parse(
    client.POST("/api/v1/admin/translate-place", { body: { name, code } }),
    S.TranslatedName,
  );
export const loadTranslations = (postId: string) =>
  parse(
    client.GET("/api/v1/admin/translations", { params: { query: { postId } } }),
    S.Translations,
  );
export const submitTranslation = (
  key: S.TranslationRequest,
  content?: S.LocalizedText,
) =>
  parse(
    content
      ? client.PUT("/api/v1/admin/translations", { body: { ...key, content } })
      : client.POST("/api/v1/admin/translations", { body: key }),
    S.Success,
  );
export const loadNavigation = () =>
  parse(client.GET("/api/v1/admin/navigation"), S.Navigation);
export const saveNavigation = (body: S.NavItem) =>
  parse(client.PUT("/api/v1/admin/navigation", { body }), S.Success);
export const removeNavigation = (
  query: ReturnType<typeof S.NavigationKey.parse>,
) =>
  parse(
    client.DELETE("/api/v1/admin/navigation", { params: { query } }),
    S.Success,
  );
export const loadStaff = () =>
  parse(client.GET("/api/v1/admin/staff"), S.StaffList);
export function saveStaff(
  body: ReturnType<typeof S.StaffInput.parse>,
  editing: boolean,
) {
  return parse(
    editing
      ? client.PUT("/api/v1/admin/staff", { body })
      : client.POST("/api/v1/admin/staff", { body }),
    S.Success,
  );
}
export const saveArticle = (body: S.ArticleDraft) =>
  parse(client.PUT("/api/v1/admin/articles", { body }), S.Success);
export const loadPlaces = () =>
  parse(client.GET("/api/v1/admin/regions"), S.Places);
export const savePlace = (body: S.PlaceEntry, editing: boolean) =>
  parse(
    editing
      ? client.PUT("/api/v1/admin/regions", { body })
      : client.POST("/api/v1/admin/regions", { body }),
    S.Success,
  );
export const removePlace = (query: ReturnType<typeof S.PlaceKey.parse>) =>
  parse(
    client.DELETE("/api/v1/admin/regions", { params: { query } }),
    S.Success,
  );
export const loadUsers = (q: string, page: number) =>
  parse(
    client.GET("/api/v1/admin/users", {
      params: { query: { q, page: String(page) } },
    }),
    S.UserPage,
  );
export const loadActivity = (query: S.Activities) =>
  parse(
    client.GET("/api/v1/admin/activity", { params: { query } }),
    S.ActivityPage,
  );
export const moderate = (body: ReturnType<typeof S.Moderation.parse>) =>
  parse(client.PUT("/api/v1/admin/moderation", { body }), S.Success);
export const saveMerchant = (body: ReturnType<typeof S.ShopInput.parse>) =>
  parse(client.PUT("/api/v1/admin/shops", { body }), S.Success);
export const creditMerchant = (body: ReturnType<typeof S.Credit.parse>) =>
  parse(client.POST("/api/v1/admin/credits", { body }), S.Receipt);
export const promote = (body: S.Promotion) =>
  parse(client.POST("/api/v1/admin/campaigns", { body }), S.Success);
export const maxVideoBytes = 10 * 1024 ** 3;
export async function uploadMedia(
  file: File,
  poster?: Blob,
  watermark?: string,
  progress?: (n: number) => void,
) {
  if (file.type.startsWith("video/") && file.size > 50 * 1024 ** 2) {
    if (file.size > maxVideoBytes) throw Error("视频最大 10 GiB");
    return uploadMovie(file, watermark, progress, poster);
  }
  const form = new FormData();
  form.set("file", file);
  if (watermark) form.set("watermark", watermark);
  if (poster) form.set("poster", poster, "poster.jpg");
  return parse(
    client.POST("/api/v1/admin/media", {
      body: { file: file.name },
      bodySerializer: () => form,
    }),
    S.Upload,
  );
}
async function uploadMovie(
  file: File,
  mark: string | undefined,
  progress: ((n: number) => void) | undefined,
  poster?: Blob,
) {
  const size = 4 * 1024 * 1024,
    total = Math.ceil(file.size / size);
  let id: string | undefined;
  for (let i = 0; i < total; i++) {
    const form = new FormData();
    form.set("file", file.slice(i * size, (i + 1) * size), "part");
    form.set("index", String(i));
    form.set("total", String(total));
    if (id) form.set("id", id);
    if (i === total - 1 && poster) form.set("poster", poster, "poster.jpg");
    if (mark) form.set("watermark", mark);
    const send = () =>
      parse(
        client.POST("/api/v1/admin/video-part", {
          body: { file: "part", index: String(i), total: String(total) },
          bodySerializer: () => form,
        }),
        S.VideoPart,
      );
    let part: ReturnType<typeof S.VideoPart.parse>;
    for (let attempt = 0; ; attempt++) {
      try {
        part = await send();
        break;
      } catch (error) {
        if (attempt >= 2) throw error;
        await new Promise((resolve) =>
          setTimeout(resolve, 1000 * (attempt + 1)),
        );
      }
    }
    id = part.id;
    progress?.(Math.floor(((i + 1) * 100) / total));
    if (part.media) return part.media;
  }
  throw Error(S.businessError("MEDIA"));
}
