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
let expiry: ReturnType<typeof setTimeout> | undefined;
function activate(session?: AuthSession) {
  clearTimeout(expiry);
  const expire = () => {
    if (!session || useAuthStore.getState().session?.token !== session.token)
      return;
    vault?.clearAll();
    resetViewer();
    closeAuth();
  };
  setToken(session?.token, expire);
  if (session)
    expiry = setTimeout(
      expire,
      Math.min(2147483647, Math.max(0, session.expiresAt - Date.now())),
    );
}
async function restore() {
  try {
    vault = await openVault();
    const id = vault.getString("active");
    if (id) {
      const session = Session.parse(JSON.parse(vault.getString(id) ?? "null"));
      if (session.userId === id && session.expiresAt > Date.now()) {
        activate(session);
        useAuthStore.setState({ session, status: "signedIn" });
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
export function logout() {
  const current = useAuthStore.getState().session;
  if (current) void api.logout(current.token).catch(() => {});
  vault?.clearAll();
  resetViewer();
  closeAuth();
}
