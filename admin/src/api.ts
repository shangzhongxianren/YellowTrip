import createClient from "openapi-fetch";
import type { paths } from "@yellow-trip/contract/public";
import { Regions, ApiError } from "@yellow-trip/contract/schemas";

const origin = import.meta.env.VITE_API_ORIGIN;
const client = createClient<paths>({
  baseUrl: origin || location.origin,
  ...(!origin && {
    fetch: async () =>
      Response.json({
        items: [
          { id: "sz", name: "南山区", country: "中国", city: "深圳" },
          { id: "dp", name: "大鹏新区", country: "中国", city: "深圳" },
          { id: "lh", name: "罗湖区", country: "中国", city: "深圳" },
          { id: "gz", name: "天河区", country: "中国", city: "广州" },
          { id: "sh", name: "黄浦区", country: "中国", city: "上海" },
          { id: "tokyo", name: "新宿区", country: "日本", city: "东京" },
        ],
      }),
  }),
});
export async function regions({ signal }: { signal: AbortSignal }) {
  const { data, error } = await client.GET("/api/v1/regions", { signal });
  if (error) throw new Error(ApiError.parse(error).message);
  return Regions.parse(data).items;
}
