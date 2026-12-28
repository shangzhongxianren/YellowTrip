import { errors, type ErrorCode } from "@yellow-trip/contract/schemas";
import type { Context } from "hono";
import { routes } from "@yellow-trip/contract/routes";
export type Bindings = {
  CHAT_EVENTS?: import("./chatEvents.ts").ChannelNamespace;
  FCM_SERVICE_ACCOUNT?: string;
  AI?: {
    run(
      model: string,
      input: Record<string, unknown>,
    ): Promise<{
      response?: string;
      choices?: { message: { content: string } }[];
    }>;
  };
  PUBLIC_GOOGLE_MAPS_JS_KEY?: string;
  MEDIA_CDN?: string;
  MEDIA?: {
    get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
    put(
      key: string,
      body: ReadableStream<Uint8Array> | ArrayBuffer,
      options: { httpMetadata: { contentType: string; cacheControl: string } },
    ): Promise<unknown>;
    delete(key: string): Promise<void>;
  };
  HYPERDRIVE?: { connectionString: string };
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
};
export type Ctx = Pick<Context<{ Bindings: Bindings }>, "req" | "env" | "json">;
export function route(path: (typeof routes)[number]["path"]) {
  if (!routes.some((r) => r.path === path))
    throw Error("Unknown contract path");
  return path.replace(/\{(\w+)\}/g, ":$1");
}
export class ApiFailure extends Error {
  status: 400 | 401 | 403 | 404 | 409 | 429 | 503;
  code: string;
  constructor(status: ApiFailure["status"], code: ErrorCode) {
    super(errors[code][0]);
    this.status = status;
    this.code = code;
  }
}
export function dbUrl(c: Ctx) {
  const url = c.env?.HYPERDRIVE?.connectionString;
  if (!url) throw new ApiFailure(503, "DATABASE");
  return url;
}
export async function body<T>(
  c: Ctx,
  schema: { parse: (input: unknown) => T },
) {
  try {
    return schema.parse(await c.req.json());
  } catch {
    throw new ApiFailure(400, "INVALID_INPUT");
  }
}
export const unauthorized = () => new ApiFailure(401, "UNAUTHORIZED");
export const forbidden = () => new ApiFailure(403, "FORBIDDEN");
