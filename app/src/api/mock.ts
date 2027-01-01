import { mockAuth } from "./mockAuth";
import * as S from "@yellow-trip/contract/schemas";
import { posts, rank, cities, categories, type Post } from "../../feed";
import { useConfig } from "../../config";
const icons = [
  "food",
  "fun",
  "hotel",
  "coast",
  "cafe",
  "trips",
  "night",
  "gallery",
  "ride",
  "mountain",
];
const url = (n: number) => "https://mock.yellowtrip.example/photos/" + n;
const picture = (id: number, ratio = 1): S.ImageData => ({
  id: String(id),
  kind: "image",
  width: 400,
  height: Math.round(400 * ratio),
  url: url(id),
});
const author = (nickname: string, id: number) => ({
  id: "a" + id,
  nickname,
  avatarUrl: url((id + 4) % 9),
  cityName: "深圳",
  badge: "本地体验官",
});
const writers = Array.from(new Set(posts.map((p) => p.author)));
const user = (p: Post) => author(p.author, writers.indexOf(p.author));
const liked = new Set<string>(),
  saved = new Set<string>(),
  following = new Set(["海边阿屿", "橙子汽水"]);
const groups = ["comments", "likes", "fans"] as const;
const unseen = new Set<string>(groups);
function totals() {
  return {
    unreadCount: unseen.size,
    ...Object.fromEntries(groups.map((g) => [g, Number(unseen.has(g))])),
  };
}
function mentioned(ids?: string[]) {
  return writers
    .map(author)
    .filter((p) => ids?.includes(p.id))
    .map(({ id, nickname }) => ({ id, nickname }));
}
const date = (i: number) =>
  new Date(Date.UTC(2026, 11, 8, 6, 30 - i * 5)).toISOString();
const threads = new Map<string, S.Reply[]>();
const sent = new Map<
  string,
  { body: string; response: ReturnType<typeof S.Posted.parse> }
>();
export function resetViewer() {
  liked.clear();
  saved.clear();
  following.clear();
  following.add("海边阿屿");
  following.add("橙子汽水");
  groups.forEach((g) => unseen.add(g));
  threads.clear();
  sent.clear();
}
function byLikes(a: S.Reply, b: S.Reply) {
  return (
    b.likeCount - a.likeCount ||
    b.createdAt.localeCompare(a.createdAt) ||
    a.id.localeCompare(b.id)
  );
}
function thread(postId: string) {
  const cached = threads.get(postId);
  if (cached) return cached;
  const post = posts.find((p) => String(p.id) === postId)!;
  const samples: [string, string, number?, number?][] =
    post.id === 0
      ? [
          ["晚风微甜", "周末想带朋友去，下午三点还能坐到窗边吗？"],
          [
            post.author,
            "三点人有点多，建议两点前来。院子里的座位也很舒服。",
            0,
          ],
          ["晚风微甜", "谢谢，准备早点出门！", 0, 1],
          [
            "阿澄吃不饱",
            "他家的可颂值得试试，外皮特别酥。早上去还有刚烤好的肉桂卷。",
          ],
          ["橙子汽水", "好想试试，明天就去。", 3],
          ["山野小鹿", "肉桂卷也很香！", 3],
          [
            "周末在路上",
            "从中山公园地铁站走过去也很方便，沿途有不少好逛的小店。",
          ],
          ["橙子汽水", "喜欢这种有树荫的小院，已收藏！"],
          ["山野小鹿", "靠窗只有两桌，周末最好早点去。", 0],
          ["木木", "上周六两点到，刚好坐到窗边。", 0],
          ["海盐", "下雨天院子有遮雨棚吗？", 0],
        ]
      : post.id === 8
        ? []
        : [
            ["木木", "收藏了，周末就去看看！"],
            [post.author, "欢迎分享你的体验～", 0],
            ["海盐", "这个地方好漂亮。"],
          ];
  const rows: S.Reply[] = [];
  samples.forEach(([name, content, root, parent = root], i) => {
    const target = parent === undefined ? null : rows[parent];
    const base = root === undefined ? null : rows[root];
    if (base) base.replyCount++;
    rows.push({
      id: postId + "_" + i,
      postId,
      content,
      author: name === post.author ? user(post) : author(name, 10 + i),
      createdAt: date(i),
      rootId: base?.id ?? null,
      replyTo: target
        ? {
            commentId: target.id,
            userId: target.author.id,
            nickname: target.author.nickname,
          }
        : null,
      replyCount: 0,
      likeCount: [28, 12, 3, 16, 4, 1, 6, 2, 9, 6, 1][i],
      viewer: { liked: i === 0, canReply: true },
    });
  });
  threads.set(postId, rows);
  return rows;
}
const tags = (p: Post) =>
  p.id === 0 ? ["咖啡", "探店"] : p.cats.includes(3) ? ["海边"] : ["周末出游"];
function card(p: Post): S.Card {
  const id = String(p.id);
  return {
    id,
    title: p.title,
    topics: tags(p),
    cover: picture(p.id, p.ratio),
    author: user(p),
    placeName: p.shop,
    distanceM: Math.round(p.km * 1000),
    likeCount: p.likes + Number(liked.has(id)),
    viewer: { liked: liked.has(id) },
  };
}
function detail(p: Post): S.Detail {
  const item = card(p),
    id = item.id;
  return {
    ...item,
    viewer: {
      ...item.viewer,
      saved: saved.has(id),
      isFollowing: following.has(p.author),
      isBlocked: false,
      canComment: true,
    },
    related: posts
      .filter((x) => x.id !== p.id && x.city === p.city)
      .slice(0, 3)
      .map(card),
    media: p.gallery.map((i) => picture(i)),
    body: p.intro + "\n\n" + p.body,
    publishedAt: date(0),
    publishRegion: "广东",
    authorRating: 5,
    shareUrl: "https://yellowtrip.example/posts/" + id,
    saveCount: Math.round(p.likes * 0.4) + Number(saved.has(id)),
    commentCount: thread(id).length,
    merchant: {
      id: "m" + id,
      name: p.shop,
      image: picture(p.gallery[1]),
      category: p.id === 2 || p.id === 4 ? "导游" : categories[p.cats[0]],
      address: cities[p.city] + "市" + p.address,
      rating: Number(p.stars),
      distanceM: item.distanceM,
      pricePerPerson: { currency: "CNY", amountMinor: 4200 },
    },
  };
}
function page<T>(items: T[], query: Record<string, string>) {
  const q = S.Paging.parse(query),
    start = Number(q.cursor ?? 0),
    end = start + Number(q.limit ?? 20);
  return {
    items: items.slice(start, end),
    nextCursor: end < items.length ? String(end) : null,
  };
}
function update(set: Set<string>, value: string, on: boolean) {
  if (on) set.add(value);
  else set.delete(value);
}
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const error = (status: number, code: string) =>
  response({ code, message: code, requestId: "local" }, status);
const itemMessages = new Map<string, S.Review[]>(),
  favorites = new Map<
    string,
    {
      shopId: string;
      productId: string | null;
      name: string;
      shopName: string;
      cover: string | null;
    }
  >();
const pictures = new Map<string, string>();
const rooms = new Map<
  string,
  {
    owner: string;
    thread: S.Conversation;
    lines: ReturnType<typeof S.ChatLine.parse>[];
  }
>();
export async function mockRequest(request: Request): Promise<Response> {
  const [path, params = ""] = request.url.split("/api/v1/")[1].split("?");
  const query: Record<string, string> = {};
  for (const pair of params.split("&").filter(Boolean)) {
    const [key, v] = pair.split("=");
    query[key] = decodeURIComponent(v.replace(/\+/g, " "));
  }
  const [resource, id, action] = path.split("/");
  if (path === "review-images")
    return response({ url: url(Math.floor(Math.random() * 8)) });
  if (path === "me/store-favorites")
    return response(page([...favorites.values()], query));
  if (resource === "shops" && action === "favorite") {
    const { productId, active } = S.SaveStore.parse(await request.json()),
      key = id + ":" + (productId ?? "");
    if (active)
      favorites.set(key, {
        shopId: id,
        productId: productId ?? null,
        shopName: "体验店",
        name: productId ? "精选体验" : "体验店",
        cover: url(3),
      });
    else favorites.delete(key);
    return response({ ok: true });
  }
  if (resource === "shops" && (action === "items" || action === "reviews")) {
    const itemId = path.split("/")[3] ?? "",
      key = id + ":" + (query.sectionId ?? "") + ":" + itemId;
    const items = itemMessages.get(key) ?? [];
    if (request.method === "GET") {
      const scored = items.flatMap((r) => (r.score ? [r.score] : []));
      return response({
        ...page(items, query),
        rating: scored.length
          ? scored.reduce((a, b) => a + b, 0) / scored.length
          : null,
        total: items.length,
        saved: favorites.has(id + ":" + itemId),
      });
    }
    const input = S.AddItemComment.safeParse(await request.json());
    if (!input.success) return error(400, "INVALID_INPUT");
    const item = {
      ...input.data,
      mentions: mentioned(input.data.mentionIds),
      id: "m" + key.replaceAll(":", "_") + "_" + items.length,
      createdAt: new Date().toISOString(),
      author: author(input.data.anonymous ? "匿名用户" : "我", 1),
    };
    itemMessages.set(key, [item, ...items]);
    if (itemId && !query.sectionId)
      itemMessages.set(id + "::", [
        { ...item, productName: "精选体验" },
        ...(itemMessages.get(id + "::") ?? []),
      ]);
    return response({ ok: true });
  }
  if (
    resource === "auth" &&
    (request.method === "POST" || id === "password-account")
  )
    return mockAuth(
      id,
      request.method === "POST" && id !== "logout" && id !== "renew"
        ? await request.json()
        : {},
      request.headers.get("Authorization"),
    );
  const config = useConfig.getState().config;
  const post = posts.find((p) => String(p.id) === id);
  const method = request.method;
  const viewerId = request.headers
    .get("Authorization")
    ?.match(/^Bearer mock-(.+)$/)?.[1];
  if (path === "me/chats") {
    if (!viewerId) return error(401, "UNAUTHORIZED");
    const own = [...rooms.values()].filter((r) => r.owner === viewerId);
    if (method === "GET") {
      const rows = own.filter((r) => !query.id || query.id === r.thread.id);
      if (query.id && !rows.length) return error(404, "NOT_FOUND");
      if (query.image) {
        const imageData = query.id && pictures.get(query.id + query.image);
        if (!imageData) return error(404, "NOT_FOUND");
        return response({ threads: [], lines: [], more: false, imageData });
      }
      const lines = query.id ? rows[0].lines : [];
      const anchor = query.after
        ? lines.findIndex((l) => l.id === query.after)
        : -1;
      const end = query.before
        ? lines.findIndex((l) => l.id === query.before)
        : lines.length;
      const slice =
        anchor >= 0
          ? lines.slice(anchor + 1)
          : lines.slice(0, Math.max(0, end));
      return response({
        threads: rows.map((r) => r.thread),
        lines: anchor >= 0 ? slice.slice(0, 50) : slice.slice(-50),
        after: anchor >= 0 ? query.after : undefined,
        more: slice.length > 50,
      });
    }
    const a = S.ChatAction.parse(await request.json());
    if (a.type === "open") {
      const found = own.find((r) => r.thread.shopId === a.shopId);
      if (found) return response({ id: found.thread.id });
      const p = posts.find((x) => "m" + x.id === a.shopId);
      if (!p) return error(404, "NOT_FOUND");
      const id = crypto.randomUUID();
      rooms.set(id, {
        owner: viewerId,
        thread: {
          id,
          shopId: a.shopId,
          shop: detail(p).merchant!.name,
          customer: viewerId,
          avatar: null,
          updated: new Date().toISOString(),
          preview: "",
          unread: 0,
        },
        lines: [],
      });
      return response({ id });
    }
    const room = rooms.get(a.id);
    if (!room || room.owner !== viewerId) return error(404, "NOT_FOUND");
    if (a.type !== "read" && !room.lines.some((l) => l.id === a.key)) {
      const product =
        a.type === "product"
          ? S.ProductSummary.parse(
              await (
                await mockRequest(
                  new Request(
                    "https://mock.yellowtrip.example/api/v1/shops/" +
                      room.thread.shopId +
                      "/products/" +
                      a.productId,
                  ),
                )
              ).json(),
            )
          : null;
      if (a.type === "image") pictures.set(a.id + a.key, a.jpeg);
      room.thread.preview =
        a.type === "image"
          ? "[图片]"
          : a.type === "text"
            ? a.text
            : "[商品] " + product!.name;
      room.thread.updated = new Date().toISOString();
      room.lines.push({
        hasImage: a.type === "image",
        id: a.key,
        staff: false,
        text: room.thread.preview,
        created: room.thread.updated,
        product,
      });
    }
    return response({ id: a.id });
  }
  if (
    method === "DELETE" &&
    resource === "comments" &&
    (!action || action === "thread")
  ) {
    if (!viewerId) return error(401, "UNAUTHORIZED");
    const rows = threads.get(id.split("_")[0]);
    const target = rows?.find(
      (row) => row.id === id && row.author.id === viewerId,
    );
    if (!rows || !target) return error(404, "NOT_FOUND");
    if (action === "thread") {
      if (target.rootId) return error(404, "NOT_FOUND");
      threads.set(
        target.postId,
        rows.filter((row) => row.id !== id && row.rootId !== id),
      );
      return response({ ok: true });
    }
    rows.splice(rows.indexOf(target), 1);
    const parent = rows.find((row) => row.id === target.rootId);
    if (parent) parent.replyCount--;
    for (const row of rows) {
      if (row.replyTo?.commentId === id) {
        row.rootId = parent?.id ?? null;
        row.replyTo = parent
          ? {
              commentId: parent.id,
              userId: parent.author.id,
              nickname: parent.author.nickname,
            }
          : null;
      } else if (row.rootId === id) {
        const ancestor = rows.find((a) => a.id === row.replyTo?.commentId);
        row.rootId = ancestor?.rootId ?? ancestor?.id ?? null;
        const head = rows.find((a) => a.id === row.rootId);
        if (head) head.replyCount++;
      }
    }
    return response({ ok: true });
  }
  if (method === "GET") {
    if (resource === "mentions")
      return response(
        page(
          writers
            .map(author)
            .filter((p) =>
              p.nickname.toLowerCase().includes(query.q.toLowerCase()),
            ),
          query,
        ),
      );
    if (resource === "people") {
      const records = posts.map(card),
        reviews = records.flatMap((post) =>
          thread(post.id).map((comment) => ({ post, comment })),
        );
      const a = records.find((p) => p.author.id === id)?.author ??
        reviews.find((r) => r.comment.author.id === id)?.comment.author ?? {
          ...author("追风的旅人", 1),
          id,
        };
      const mine = records.filter((p) => p.author.id === id),
        messages = reviews.filter((r) => r.comment.author.id === id);
      const fans = writers.map(author).filter((u) => u.id !== id),
        friends = fans.filter((u) => following.has(u.nickname));
      if (action === "connections")
        return response(page(query.tab === "fans" ? fans : friends, query));
      const items: S.Activity[] =
        query.tab === "comments"
          ? messages
          : (query.tab === "likes"
              ? records.filter((r) => r.viewer.liked)
              : mine
            ).map((post) => ({ post }));
      return response({
        ...page(items, query),
        author: a,
        cover: mine[0]?.cover.url ?? a.avatarUrl,
        fans: fans.length,
        following: friends.length,
        likes: mine.reduce((n, r) => n + r.likeCount, 0),
        comments: messages.length,
        isFollowing: following.has(a.nickname),
      });
    }
    if (resource === "shops") {
      const p = posts.find((x) => "m" + x.id === id);
      if (!p) return error(404, "NOT_FOUND");
      const m = detail(p).merchant!;
      const products = ["单人体验", "双人体验", "节日限定"].map((name, i) => ({
        name,
        id: String(i),
        cover: url(p.gallery[i % p.gallery.length]),
        summary: p.intro.slice(0, 100),
        category: i === 2 ? "限时" : "精选",
        currency: "CNY",
        priceMinor: 4200 * (i + 1),
      }));
      if (action === "products") {
        const product = products.find((x) => x.id === path.split("/")[3]);
        if (!product) return error(404, "NOT_FOUND");
        return response({
          ...product,
          shopId: id,
          shopName: m.name,
          blocks: [
            { kind: "heading", text: "体验详情", bold: true, italic: false },
            { kind: "paragraph", text: p.body, bold: false, italic: false },
            { kind: "image", url: m.image.url },
          ],
        });
      }
      const reviews = itemMessages.get(id + "::") ?? [];
      return response({
        ...m,
        shopId: id,
        cover: m.image.url,
        hours: "10:00 – 21:00",
        maps:
          "https://www.google.com/maps/search/?api=1&query=" +
          encodeURIComponent(m.name),
        comments: reviews.length,
        posts: [card(p)],
        intro: p.intro,
        products,
        sections: [
          {
            kind: "gallery",
            id: "tour",
            title: "店内环境",
            items: p.gallery.map((n, i) => ({
              id: String(i),
              name: m.name,
              description: "",
              tag: "",
              image: url(n),
            })),
          },
        ],
        items: [],
        nextCursor: null,
      });
    }
    if (path === "map/shops") {
      const origin = {
        lat: Number(query.lat ?? 22.54),
        lng: Number(query.lng ?? 113.93),
      };
      return response({
        items: posts.slice(0, 12).map((p, i) => {
          const m = detail(p).merchant!;
          const angle = i * 2.4,
            radius = 0.004 * (i + 1);
          return {
            id: m.id,
            name: m.name,
            category: m.category,
            address: m.address,
            rating: m.rating,
            lat: origin.lat + Math.cos(angle) * radius,
            lng: origin.lng + Math.sin(angle) * radius,
            distanceM: query.lat ? Math.round(radius * 111000) : null,
            reviews: itemMessages.get(m.id + "::")?.length ?? 0,
            hours: "10:00 – 21:00",
            images: [...new Set([m.image.url, ...p.gallery.map(url)])].slice(
              0,
              3,
            ),
          };
        }),
      });
    }
    if (path === "regions")
      return response({
        items: cities.map((name, i) => ({ id: String(i), name })),
      });
    if (path === "guides") {
      const q = S.GuideQuery.parse(query);
      const items = posts
        .filter((p) => !q.regionId || String(p.city) === q.regionId)
        .map((p) => ({ post: card(p), merchant: detail(p).merchant! }))
        .filter(
          ({ post, merchant }) =>
            merchant.category === "导游" &&
            (!q.q ||
              (q.q.startsWith("#")
                ? post.topics?.includes(q.q.slice(1))
                : [
                    post.title,
                    merchant.name,
                    merchant.address,
                    ...(post.topics ?? []),
                  ].some((v) => v.includes(q.q!)))),
        );
      return response(page(items, query));
    }
    if (path === "home/services")
      return response({
        items: [],
        nextCursor: null,
        categories: [],
        areas: [],
      });
    if (path === "home/home-banner" || path === "home/mine-ad")
      return response({ ad: null });
    if (path === "home/launch-ad") return response({ ad: null });
    if (path === "home/config")
      return response({
        regionId: query.regionId,
        version: 1,
        searchHint: query.regionId === "0" ? "南头古城  咖啡" : "东山口  咖啡",
        channels: config.channels.map(({ name }, i) => ({
          id: String(i),
          title: name,
        })),
        shortcuts: categories.map((label, i) => ({
          id: String(i),
          label,
          iconKey: icons[i],
          target: { kind: "category", targetId: String(i) },
        })),
      });
    if (path === "feed" || path === "search") {
      const search = path === "search";
      const q = search ? S.SearchQuery.parse(query) : S.FeedQuery.parse(query);
      const tab =
        query.mode === "channel"
          ? Number(query.channelId) + 3
          : query.mode === "following"
            ? 0
            : query.mode === "nearby"
              ? 2
              : 1;
      const list = rank(
        Number(q.regionId ?? 0),
        tab,
        [...following],
        [],
        "",
        Number(query.categoryId ?? -1),
        config,
      )
        .filter((p) => {
          const q = query.q ?? "";
          return /^[#＃]/.test(q)
            ? tags(p).includes(q.slice(1))
            : [p.title, p.shop, p.address, p.author, ...tags(p)]
                .join("")
                .includes(q);
        })
        .map(card);
      return response(
        search
          ? page(
              list.map((post) => ({ kind: "post", post })),
              query,
            )
          : page(list, query),
      );
    }
    if (path === "me/messages/unread-count") return response(totals());
    if (path === "me/saved")
      return response(
        page(posts.filter((p) => saved.has(String(p.id))).map(card), query),
      );
    if (path === "me/messages")
      return response(
        page(
          ["回复了你的评论", "赞了你的动态", "关注了你"]
            .map((text, i) => ({
              id: String(i),
              text,
              author: user(posts[i]),
              group: groups[i],
              unread: unseen.has(groups[i]),
            }))
            .filter((m) => !query.group || query.group === m.group),
          query,
        ),
      );
    if (resource === "posts" && post) {
      if (!action) return response(detail(post));
      if (action === "comments") {
        const roots = thread(id).filter((c) => !c.rootId);
        roots.sort((a, b) =>
          query.sort === "latest"
            ? b.createdAt.localeCompare(a.createdAt)
            : b.likeCount - a.likeCount,
        );
        const result = page(roots, query);
        return response({
          ...result,
          items: result.items.map((root) => ({
            ...root,
            topReplies: thread(id)
              .filter((r) => r.rootId === root.id)
              .sort(byLikes)
              .slice(0, 3),
          })),
        });
      }
    }
    if (resource === "comments" && action === "replies")
      return response(
        page(
          thread(id.split("_")[0])
            .filter((c) => c.rootId === id)
            .sort(byLikes),
          query,
        ),
      );
  }
  if (method === "PUT") {
    if (path === "me/push-device") {
      S.PushDevice.parse(await request.json());
      return response({ ok: true });
    }
    if (path === "me/messages/read-all") {
      if (query.messageId) unseen.delete(groups[Number(query.messageId)]);
      else if (query.group) unseen.delete(query.group);
      else unseen.clear();
      return response(totals());
    }
    const { active } = S.Toggle.parse(await request.json());
    if (resource === "posts" && post) {
      update(action === "like" ? liked : saved, id, active);
      const p = detail(post);
      return response({
        active,
        count: action === "like" ? p.likeCount : p.saveCount,
      });
    }
    if (resource === "users") {
      update(following, writers[Number(id.slice(1))], active);
      return response({ isFollowing: active, isBlocked: false });
    }
    if (resource === "comments") {
      const comment = thread(id.split("_")[0]).find((c) => c.id === id);
      if (!comment) return error(404, "NOT_FOUND");
      comment.likeCount += Number(active) - Number(comment.viewer.liked);
      comment.viewer.liked = active;
      return response({ active, count: comment.likeCount });
    }
  }
  if (method === "POST" && action === "comments" && post) {
    const body = S.NewComment.parse(await request.json());
    const key = id + ":" + S.Id.parse(request.headers.get("Idempotency-Key"));
    const old = sent.get(key);
    if (old)
      return old.body === JSON.stringify(body)
        ? response(old.response, 201)
        : error(409, "IDEMPOTENCY_CONFLICT");
    const rows = thread(id);
    const target = rows.find((c) => c.id === body.replyToId);
    if (body.replyToId && !target?.viewer.canReply)
      return error(403, "FORBIDDEN");
    const root = rows.find((c) => c.id === (target?.rootId ?? target?.id));
    if (root) root.replyCount++;
    const comment: S.Reply = {
      id: id + "_new" + sent.size,
      postId: id,
      author: { ...author("我", 99), id: viewerId ?? "a99" },
      content: body.content,
      images: body.images,
      mentions: mentioned(body.mentionIds),
      createdAt: new Date().toISOString(),
      rootId: root?.id ?? null,
      replyTo: target
        ? {
            commentId: target.id,
            userId: target.author.id,
            nickname: target.author.nickname,
          }
        : null,
      replyCount: 0,
      likeCount: 0,
      viewer: { liked: false, canReply: true },
    };
    rows.push(comment);
    const result = {
      comment,
      commentCount: rows.length,
      rootReplyCount: root?.replyCount ?? null,
    };
    sent.set(key, { body: JSON.stringify(body), response: result });
    return response(result, 201);
  }
  return error(404, "NOT_FOUND");
}
