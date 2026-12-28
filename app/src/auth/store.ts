import { businessError } from "@yellow-trip/contract/schemas";
import { create } from "zustand";
import { Session, type AuthSession } from "@yellow-trip/contract/schemas";
import { resetViewer } from "../api/mock";
import { api, setToken } from "../api/client";
import { openVault } from "./vault";
type State = {
  status: "restoring" | "guest" | "registering" | "signedIn";
  session?: AuthSession;
  open: boolean;
};
export const useAuthStore = create<State>(() => ({
  status: "restoring",
  open: false,
}));
let pending: ((ok: boolean) => void) | undefined;
let vault: Awaited<ReturnType<typeof openVault>> | undefined;
// The native vault is encrypted per environment and cleared on logout/expiry.
export function chatStorage(uid: string | undefined, room?: string) {
  if (!uid || !vault || useAuthStore.getState().session?.userId !== uid) return;
  const storage = vault;
  const key = "chat.v1:" + uid + ":" + (room ?? "inbox");
  return {
    read: () => storage.getString(key),
    write: (value: string) => {
      if (useAuthStore.getState().session?.userId === uid)
        storage.set(key, value);
    },
  };
}
let expiry: ReturnType<typeof setTimeout> | undefined;
let nextTouch = 0;
let renewing: string | undefined;
export function touchLogin(force = false) {
  const current = useAuthStore.getState().session;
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
  void api
    .renew()
    .then(({ expiresAt }) => {
      const session = useAuthStore.getState().session;
      if (
        !session ||
        session.token !== current.token ||
        expiresAt <= session.expiresAt
      )
        return;
      const updated = { ...session, expiresAt };
      vault?.set(updated.userId, JSON.stringify(updated));
      activate(updated);
      useAuthStore.setState({ session: updated });
    })
    .catch(() => {})
    .finally(() => {
      if (renewing === current.token) renewing = undefined;
    });
}
function activate(session?: AuthSession) {
  nextTouch = Date.now() + 3600000;
  clearTimeout(expiry);
  const expire = () => {
    if (!session || useAuthStore.getState().session?.token !== session.token)
      return;
    if (session.expiresAt > Date.now()) {
      schedule();
      return;
    }
    vault?.clearAll();
    resetViewer();
    closeAuth();
  };
  setToken(session?.token, expire);
  function schedule() {
    if (session)
      expiry = setTimeout(
        expire,
        Math.min(2147483647, Math.max(0, session.expiresAt - Date.now())),
      );
  }
  schedule();
}
async function restore() {
  try {
    vault = await openVault();
    const id = vault.getString("active");
    if (id) {
      const session = Session.parse(JSON.parse(vault.getString(id) ?? "null"));
      // Older preview builds stored mock sessions in the shared test vault.
      const matchesBackend =
        session.token.startsWith("mock-") ===
        (process.env.EXPO_PUBLIC_MOCK_API === "1");
      if (
        matchesBackend &&
        session.userId === id &&
        session.expiresAt > Date.now()
      ) {
        activate(session);
        useAuthStore.setState({ session, status: "signedIn" });
        touchLogin(true);
        return;
      }
      vault.clearAll();
    }
  } catch {
    vault?.clearAll();
  }
  useAuthStore.setState({ status: "guest" });
}
export const restored = restore();
export async function guard() {
  if (useAuthStore.getState().status === "restoring") await restored;
  const { session, open } = useAuthStore.getState();
  if (open) return false;
  if (session && session.expiresAt > Date.now()) return true;
  if (session) logout();
  return new Promise<boolean>((resolve) => {
    pending = resolve;
    useAuthStore.setState({ open: true });
  });
}
export function closeAuth(session?: AuthSession) {
  if (session) {
    if (!vault) throw Error(businessError("VAULT"));
    vault.set(session.userId, JSON.stringify(session));
    vault.set("active", session.userId);
  }
  activate(session);
  const resolve = pending;
  pending = undefined;
  useAuthStore.setState({
    status: session ? "signedIn" : "guest",
    open: false,
    session,
  });
  resolve?.(!!session);
}
export function updateNickname(userId: string, nickname: string) {
  const current = useAuthStore.getState().session;
  if (current?.userId !== userId) return;
  const session = { ...current, nickname };
  vault?.set(userId, JSON.stringify(session));
  useAuthStore.setState({ session });
}
export function logout() {
  const current = useAuthStore.getState().session;
  if (current) void api.logout(current.token).catch(() => {});
  vault?.clearAll();
  resetViewer();
  closeAuth();
}
