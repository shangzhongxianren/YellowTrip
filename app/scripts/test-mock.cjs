process.env.EXPO_PUBLIC_MOCK_API = "1";
const assert = require("node:assert/strict");
const { api, setToken, regionLocale } = require("../dist-api/src/api/client");
const S = require("@yellow-trip/contract/schemas");
const doc = require("../../contract/generated/openapi.json");
const { mockRequest } = require("../dist-api/src/api/mock");
async function test() {
  const nearby = await api.mapShops("0", { lat: "22.540", lng: "113.930" });
  assert.ok(nearby.items.length > 1);
  assert.equal(
    new Set(nearby.items.map((x) => x.id)).size,
    nearby.items.length,
  );
  assert.ok(
    nearby.items.every(
      (x, i, a) =>
        x.distanceM !== null && (!i || x.distanceM >= a[i - 1].distanceM),
    ),
  );
  assert.equal((await api.shop(nearby.items[0].id)).name, nearby.items[0].name);
  assert.ok((await api.mapShops("0")).items.every((x) => x.distanceM === null));
  assert.ok(!S.MapQuery.safeParse({ regionId: "sz", lat: "10" }).success);
  assert.ok(
    !S.MapQuery.safeParse({ regionId: "sz", lat: "91", lng: "0" }).success,
  );
  const {
    measuredFeed,
    scrollIntent,
    gap,
  } = require("../dist-api/src/screens/Home/helpers/layout");
  let bar = { hidden: false, anchor: 0, focused: false };
  const move = (y, max = 800, h = 48) => {
    bar = { ...bar, ...scrollIntent(bar, y, max, h) };
    return bar.hidden;
  };
  assert.equal(move(47), false);
  assert.equal(move(48), true);
  assert.equal(move(820), true);
  assert.equal(move(800), true);
  assert.equal(move(736, 736), true);
  assert.equal(move(709, 736), true);
  assert.equal(move(708, 736), false);
  assert.equal(move(-10), false);
  assert.equal(move(50, 50, 56), false);
  assert.equal(move(59, 120, 56), true);
  bar.focused = true;
  assert.equal(move(100), false);
  const cards = Array.from({ length: 17 }, (_, i) => ({
    id: String(i),
    title: String(i),
  }));
  const heights = new Map(
    cards.map(({ id }, i) => [id, i % 3 === 0 ? 282 : 261]),
  );
  const bottoms = [0, 0];
  const placed = [];
  for (const block of measuredFeed(cards, heights, false).rows) {
    const edge = Math.max(...bottoms);
    block.columns.forEach(({ top, posts }, i) => {
      assert.equal(edge + top, bottoms[i]);
      for (const p of posts) {
        placed.push({ id: p.id, y: bottoms[i] });
        bottoms[i] += heights.get(p.id) + gap;
      }
    });
    assert.deepEqual(
      block.offsets,
      bottoms.map((y) => y - Math.max(...bottoms)),
    );
  }
  assert.equal(gap, 12);
  assert.deepEqual(
    placed.sort((a, b) => a.y - b.y).map((p) => p.id),
    cards.map((p) => p.id),
  );
  assert.equal(measuredFeed(cards, heights, true).rows.length, cards.length);
  {
    const first = measuredFeed(cards.slice(0, 4), heights, false).rows;
    const partial = new Map([...heights].slice(0, 4));
    partial.set("6", 261);
    const pending = measuredFeed(cards, partial, false);
    assert.deepEqual(pending.rows, first);
    assert.ok(pending.missing.includes("4"));
    assert.equal(measuredFeed(cards, new Map(), false).rows.length, 0);
    const full = measuredFeed(cards, heights, false).rows;
    assert.deepEqual(full.slice(0, 1), first);
    assert.equal(
      full.reduce((sum, b) => sum + b.height, 0),
      Math.max(...bottoms),
    );
    assert.deepEqual(
      measuredFeed(cards, new Map([...heights].reverse()), false).rows,
      full,
    );
    assert.equal(
      measuredFeed(
        [cards[0], { id: "duplicate-title", title: "0" }],
        new Map(),
        false,
      ).missing.length,
      1,
    );
  }
  assert.equal(regionLocale, "zh-Hans");
  const {
    mentionParts,
    mentionAt,
    completedNames,
  } = require("../dist-api/src/components/mentionText");
  const real = { id: "p", nickname: "小黄" };
  assert.deepEqual(completedNames("给 @小黄 你好，@小黄，@旅行！m@abc.com "), [
    "小黄",
    "旅行",
  ]);
  assert.equal(mentionAt("你好@小", 4).query, "小");
  assert.equal(mentionAt("@小黄 你好", 6), undefined);
  assert.equal(mentionParts("@小黄 你好", [real])[0].person.id, "p");
  assert.equal(mentionParts("@小黄瓜", [real])[0].person, undefined);
  assert.equal(mentionParts("@路人", [])[0].person, undefined);
  const {
    selectVideo,
    stablePath,
    videoAspect,
    videoFrame,
  } = require("../dist-api/src/screens/PostDetail/hooks/videoSource");
  const master = "/api/v1/hls/ticket/master.m3u8";
  assert.equal(
    stablePath(master, "#EXTM3U\r\nlow.m3u8\r\nhigh.m3u8\r\nfhd.m3u8"),
    "/api/v1/hls/ticket/high.m3u8",
  );
  assert.equal(stablePath(master, "low.m3u8"), "/api/v1/hls/ticket/low.m3u8");
  assert.equal(stablePath(master, "https://example.org/high.m3u8"), master);
  assert.equal(videoAspect({ width: -1, height: -1 }, 9 / 16), 9 / 16);
  assert.equal(videoAspect({ width: 0, height: 720 }, Infinity), 16 / 9);
  assert.equal(videoAspect({ width: 1280, height: 720 }, 1), 16 / 9);
  for (const [w, h] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [480, 1024],
    [480, 320],
  ]) {
    for (const a of [9 / 16, 9 / 21, 1, 16 / 9, 21 / 9]) {
      const inset = Math.round(h * 0.62) + 40;
      const { fitHeight, endScale, fullScale, rotate } = videoFrame(
        w,
        h,
        a,
        inset,
      );
      assert.ok(fitHeight <= h && fitHeight * a <= w + 1e-6);
      assert.ok(
        endScale > 0 &&
          endScale <= 1 &&
          fitHeight * endScale <= h - inset + 1e-6,
      );
      assert.ok(fitHeight * fullScale <= (rotate ? w : h) + 1e-6);
      assert.ok(w * fullScale <= (rotate ? h : w) + 1e-6);
    }
  }
  const { windowStart, tick } = require("../dist-api/src/monitoring/frames");
  const {
    monitoringEnvironment,
  } = require("../dist-api/src/monitoring/environment");
  assert.equal(monitoringEnvironment("test", false), "test");
  assert.equal(monitoringEnvironment("production", false), "production");
  assert.equal(monitoringEnvironment("production", true), undefined);
  for (const env of [undefined, "", "prod", "staging"])
    assert.equal(monitoringEnvironment(env, false), undefined);
  const base = "https://media-dev.mewpupu.com/sample";
  for (const tier of ["wifi", "mobile"])
    assert.equal(
      selectVideo(base + ".mp4", tier === "wifi"),
      base + ".v1." + tier + ".mp4",
    );
  for (const url of [
    base + ".mp4?signature=abc",
    "https://example.com/sample.mp4",
    base + ".v1.mobile.mp4",
  ])
    assert.equal(selectVideo(url, true), url);
  let w = windowStart();
  tick(w, 1);
  tick(w, 1);
  tick(w, -1);
  tick(w, 3);
  for (let i = 1; i < 180; i++) tick(w, 1 + (i * 1000) / 60);
  assert.deepEqual(tick(w, 3001), { fps: 60, slowPercent: 0, worstMs: 17 });
  for (let i = 1; i < 90; i++) tick(w, 3001 + (i * 1000) / 30);
  assert.deepEqual(tick(w, 6001), { fps: 30, slowPercent: 100, worstMs: 33 });
  const operations = Object.values(doc.paths).flatMap((obj) =>
    Object.values(obj).map((v) => v.operationId),
  );
  assert.equal(new Set(operations).size, operations.length);
  const sms = { channel: "sms", address: "+66812345678" };
  const { challengeId, retryAfter } = await api.code(sms);
  assert.equal(retryAfter, 60);
  await assert.rejects(api.code(sms), /稍后/);
  await assert.rejects(api.verify(challengeId, "000000"), /有误/);
  const { ticket, registrationToken } = await api.verify(challengeId, "123456");
  await assert.rejects(api.verify(challengeId, "123456"), /过期/);
  const session = await api.register(ticket, "小满", 1, registrationToken);
  assert.equal(session.nickname, "小满");
  await assert.rejects(
    api.register(ticket, "小满", 1, registrationToken),
    /超时/,
  );
  const again = await api.code(sms);
  assert.equal(
    (await api.verify(again.challengeId, "123456")).userId,
    session.userId,
  );
  const mail = await api.code({
    channel: "email",
    address: "demo@example.com",
  });
  assert.equal((await api.verify(mail.challengeId, "123456")).userId, "demo");
  const email = "signup@example.org";
  const sendPasswordCode = async () =>
    (await api.code({ channel: "email", address: email })).challengeId;
  const otp = await sendPasswordCode();
  await assert.rejects(
    api.confirmPassword(otp, "000000", "signup", "test-pass1"),
    /有误/,
  );
  const signup = await api.confirmPassword(
    otp,
    "123456",
    "signup",
    "test-pass1",
  );
  const created = await api.register(
    signup.ticket,
    "小雨",
    null,
    signup.registrationToken,
  );
  await assert.rejects(
    api.confirmPassword(otp, "123456", "signup", "test-pass1"),
    /过期/,
  );
  await assert.rejects(api.passwordLogin(email, "incorrect"), /密码错误/);
  assert.equal(
    (await api.passwordLogin(email, "test-pass1")).userId,
    created.userId,
  );
  setToken(created.token);
  assert.equal((await api.passwordAccount()).email, email);
  await api.confirmPassword(
    await sendPasswordCode(),
    "123456",
    "change",
    "test-pass2",
  );
  await assert.rejects(api.passwordLogin(email, "test-pass1"), /密码错误/);
  assert.equal(
    (await api.passwordLogin(email, "test-pass2")).userId,
    created.userId,
  );
  setToken(undefined);
  await api.confirmPassword(
    await sendPasswordCode(),
    "123456",
    "reset",
    "test-pass3",
  );
  assert.equal(
    (await api.passwordLogin(email, "test-pass3")).userId,
    created.userId,
  );
  const { items: regions } = await api.regions();
  const regionId = regions[0].id;
  assert.deepEqual(await api.mineAd(new AbortController().signal), {
    ad: null,
  });
  assert.deepEqual(await api.launchAd(new AbortController().signal), {
    ad: null,
  });
  const guides = await api.guides(regionId);
  assert.equal(guides.items.length, 2);
  for (const { post, merchant } of guides.items) {
    const topic = post.topics[0];
    assert.ok(topic);
    const matches = await api.guides(regionId, "#" + topic);
    assert.ok(matches.items.some((entry) => entry.post.id === post.id));
    assert.ok(
      matches.items.every((entry) => entry.post.topics.includes(topic)),
    );
    const article = await api.detail(post.id);
    assert.equal(article.merchant.category, "导游");
    assert.equal(article.merchant.id, merchant.id);
    assert.equal((await api.shop(merchant.id)).name, merchant.name);
  }
  assert.equal((await api.guides(regionId, "骑行")).items.length, 1);
  assert.equal((await api.guides("1")).items.length, 0);
  const config = await api.config(regionId);
  assert.equal(config.shortcuts.length, 10);
  const q = { regionId, mode: "city", limit: "4" };
  const first = await api.feed(q);
  const last = await api.feed({ ...q, cursor: first.nextCursor });
  assert.equal(last.nextCursor, null);
  assert.equal(
    new Set([...first.items, ...last.items].map((item) => item.id)).size,
    8,
  );
  assert.deepEqual(
    first.items.slice(0, 2).map((p) => p.id),
    ["0", "1"],
  );
  assert.equal((await api.search(regionId, "南头古城")).items[0].id, "0");
  for (const invalid of [
    { mode: "channel" },
    { mode: "nearby" },
    { limit: "51" },
    { lat: "99", lng: "118" },
  ]) {
    assert.equal(S.FeedQuery.safeParse({ ...q, ...invalid }).success, false);
  }
  assert.equal(S.Toggle.safeParse({ active: "false" }).success, false);
  assert.equal(S.NewComment.safeParse({ content: "   " }).success, false);
  const post = await api.detail("0");
  assert.equal((await api.search(regionId, "#探店")).items[0].id, "0");
  assert.equal((await api.search(regionId, "#探")).items.length, 0);
  assert.equal(post.commentCount, 11);
  const person = await api.person(post.author.id, "posts");
  assert.ok(person.items.some((i) => i.post.id === post.id));
  assert.ok((await api.person(post.author.id, "comments")).items.length);
  assert.ok((await api.connections(post.author.id, "fans")).items.length);
  const shop = await api.shop(post.merchant.id);
  assert.equal(shop.items.length, 0);
  const storeTarget = { shopId: shop.shopId },
    productTarget = { ...storeTarget, itemId: shop.products[0].id };
  await api.favorite(shop.shopId, undefined, true);
  await api.favorite(shop.shopId, productTarget.itemId, true);
  assert.equal((await api.favorites()).items.length, 2);
  await api.review(storeTarget, { score: 3, content: "不错" });
  await api.review(productTarget, {
    score: 5,
    content: "满意",
    anonymous: true,
  });
  assert.equal((await api.reviews(storeTarget)).rating, 4);
  assert.equal((await api.reviews(productTarget)).rating, 5);
  assert.ok(shop.sections.length);
  const block = shop.sections[0],
    entry = block.items[0];
  await api.addItemComment(shop.shopId, entry.id, block.id, "测试");
  assert.equal(
    (await api.itemComments(shop.shopId, entry.id, block.id)).items[0].content,
    "测试",
  );
  assert.equal(
    (await api.itemComments(shop.shopId, entry.id)).items[0].score,
    5,
  );
  const product = await api.product(shop.shopId, shop.products[0].id);
  assert.equal(product.priceMinor, 4200);
  assert.equal(product.blocks[2].kind, "image");
  assert.equal(post.merchant.distanceM, 800);
  const root = (await api.comments(post.id, "hot")).items[0];
  assert.equal(root.replyCount, 5);
  assert.deepEqual(
    root.topReplies.map((r) => r.likeCount),
    [12, 9, 6],
  );
  const replies = await api.replies(root.id);
  assert.deepEqual(root.topReplies, replies.items);
  assert.deepEqual(
    replies.items.map((r) => r.likeCount),
    [12, 9, 6],
  );
  assert.ok(replies.nextCursor);
  const rest = await api.replies(root.id, replies.nextCursor);
  assert.deepEqual(
    rest.items.map((r) => r.likeCount),
    [3, 1],
  );
  assert.equal(rest.nextCursor, null);
  const target = replies.items[0].id;
  const send = () => api.send(post.id, "回复测试", "dedupe-1", target);
  const result = await send();
  assert.equal(result.comment.rootId, root.id);
  assert.equal(result.comment.replyTo.commentId, target);
  assert.deepEqual(await send(), result);
  await assert.rejects(
    api.send(post.id, "不同内容", "dedupe-1", target),
    /IDEMPOTENCY_CONFLICT/,
  );
  await assert.rejects(
    api.send("1", "不能跨文章回复", "dedupe-2", target),
    /FORBIDDEN/,
  );
  assert.equal((await api.detail("0")).commentCount, 12);
  assert.deepEqual(
    await api.react("0", "like", true),
    await api.react("0", "like", true),
  );
  assert.equal((await api.detail("0")).likeCount, 327);
  assert.equal((await api.likeComment(root.id, false)).count, 27);
  await api.react("0", "save", true);
  assert.equal((await api.saved()).items[0].id, post.id);
  await api.follow(post.author.id, true);
  assert(
    (await api.feed({ ...q, mode: "following" })).items.some(
      (p) => p.id === "0",
    ),
  );
  assert.equal((await api.unread()).unreadCount, 3);
  assert.equal((await api.messages("likes")).items.length, 1);
  assert.equal((await api.read("likes")).comments, 1);
  await api.read();
  assert((await api.messages()).items.every((m) => !m.unread));
  assert.equal((await api.unread()).unreadCount, 0);
  assert.equal((await api.comments("8", "latest")).items.length, 0);
  setToken("mock-demo");
  const { id: chatId } = await api.chat({ type: "open", shopId: shop.shopId });
  assert.equal(
    chatId,
    (await api.chat({ type: "open", shopId: shop.shopId })).id,
  );
  const offer = {
    id: chatId,
    key: crypto.randomUUID(),
    type: "product",
    productId: product.id,
  };
  await api.chat(offer);
  await api.chat(offer);
  assert.equal((await api.chats(chatId)).lines.length, 1);
  assert.equal((await api.chats(chatId)).lines[0].product.id, product.id);
  await api.chat({
    id: chatId,
    key: crypto.randomUUID(),
    type: "text",
    text: "营业时间",
  });
  assert.equal((await api.chats()).threads[0].preview, "营业时间");
  const {
    resolveChatNotification,
    unreadTotal,
    nextNotice,
  } = require("../dist-api/src/api/inbox");
  const inbox = (await api.chats()).threads;
  assert.equal(
    unreadTotal(2, [
      { ...inbox[0], unread: 3 },
      { ...inbox[0], unread: 4 },
    ]),
    9,
  );
  assert.equal(unreadTotal(0, inbox), 0);
  const room = {
    ...inbox[0],
    unread: 1,
    updated: new Date(2000).toISOString(),
  };
  const priorInbox = { rooms: inbox, counts: { comments: 0 } },
    fresh = { rooms: [room] };
  assert.equal(nextNotice({}, fresh, undefined, 0), undefined);
  assert.equal(nextNotice(priorInbox, fresh, undefined, 0).chat, room.id);
  assert.equal(nextNotice(priorInbox, fresh, room.id, 0), undefined);
  assert.equal(nextNotice(fresh, fresh, undefined, 0), undefined);
  assert.equal(nextNotice(priorInbox, fresh, undefined, 3000), undefined);
  assert.equal(
    nextNotice(priorInbox, { counts: { likes: 1, comments: 0 } }, undefined, 0),
    undefined,
  );
  const commentAlert = {
    counts: {
      comments: 1,
      latestComment: {
        id: "r",
        postId: "p",
        created: room.updated,
        reply: true,
      },
    },
  };
  assert.equal(nextNotice(priorInbox, commentAlert, undefined, 0).post, "p");
  assert.equal(nextNotice(commentAlert, commentAlert, undefined, 0), undefined);
  const picture = {
    type: "image",
    id: chatId,
    key: crypto.randomUUID(),
    jpeg: "/9j/4AACTED/2Q==",
  };
  const {
    encodeHistory,
    decodeHistory,
  } = require("../dist-api/src/api/chatCache");
  const stored = encodeHistory(await api.chats(chatId));
  assert.equal(decodeHistory("oops", chatId), undefined);
  assert.equal(decodeHistory(stored, crypto.randomUUID()), undefined);
  const disk = decodeHistory(stored, chatId);
  assert.equal(disk.lines.length, 2);
  await api.chat(picture);
  const download = (after) => api.chats(chatId, undefined, undefined, after);
  const increment = await download(disk.lines.at(-1).id);
  assert.deepEqual(
    increment.lines.map((l) => l.id),
    [picture.key],
  );
  const combined = await S.syncChat(chatId, () => disk, download);
  assert.equal(combined.lines.length, 3);
  assert.equal(combined.lines.at(-1).hasImage, true);
  assert.equal((await download(picture.key)).lines.length, 0);
  assert.equal(
    (await S.syncChat(chatId, () => combined, download)).lines,
    combined.lines,
  );
  const burst = Array.from({ length: 205 }, (_, i) => ({
    ...disk.lines[1],
    id: crypto.randomUUID(),
    text: String(i),
  }));
  const archive = encodeHistory({
    ...combined,
    lines: burst,
    imageData: picture.jpeg,
    ticket: crypto.randomUUID(),
  });
  const recent = decodeHistory(archive, chatId);
  assert.equal(recent.more, true);
  assert.equal(recent.lines.length, 200);
  assert.equal(recent.lines[0].text, "5");
  assert.equal(recent.imageData, undefined);
  assert.equal(recent.ticket, undefined);
  const chunked = await S.syncChat(
    chatId,
    () => combined,
    async (after) => {
      const start =
        after === picture.key ? 0 : burst.findIndex((l) => l.id === after) + 1;
      return {
        ...combined,
        after,
        lines: burst.slice(start, start + 50),
        more: start + 50 < burst.length,
      };
    },
  );
  assert.deepEqual(chunked.lines, [...combined.lines, ...burst]);
  const previous = S.prependHistory(recent, {
    ...combined,
    lines: burst.slice(0, 6),
  });
  assert.deepEqual(previous.lines, burst);
  assert.equal(previous.more, false);
  const lost = await S.syncChat(chatId, () => recent, download);
  assert.deepEqual(lost.lines, combined.lines);
  await assert.rejects(
    S.syncChat(
      chatId,
      () => combined,
      async (after) => ({ ...combined, after, lines: [], more: true }),
    ),
    /cursor/,
  );
  assert.equal((await api.chats(chatId)).lines.at(-1).hasImage, true);
  assert.equal(
    (await api.chats(chatId, undefined, picture.key)).imageData,
    picture.jpeg,
  );
  const tap = { kind: "chat", chatId };
  assert.equal(await resolveChatNotification(tap, api.chats), chatId);
  const noLoad = () =>
    assert.fail("invalid notification must not fetch a thread");
  assert.equal(
    await resolveChatNotification({ ...tap, kind: "post_like" }, noLoad),
    undefined,
  );
  assert.equal(
    await resolveChatNotification({ ...tap, chatId: "---" }, noLoad),
    undefined,
  );
  const own = await api.send("8", "自己发布", "delete-root");
  setToken("mock-other");
  assert.equal(await resolveChatNotification(tap, api.chats), undefined);
  await assert.rejects(api.chats(chatId), /NOT_FOUND/);
  await assert.rejects(api.chats(chatId, undefined, picture.key), /NOT_FOUND/);
  const child = await api.send(
    "8",
    "其他人的回复",
    "thread-child",
    own.comment.id,
  );
  await assert.rejects(api.deleteThread(own.comment.id), /NOT_FOUND/);
  await assert.rejects(api.deleteThread(child.comment.id), /NOT_FOUND/);
  await api.send("8", "嵌套的回复", "grandchild", child.comment.id);
  setToken("mock-demo");
  await api.deleteThread(own.comment.id);
  const kept = (await api.comments("8", "latest")).items;
  assert.equal(kept.length, 0);
  assert.equal((await api.replies(own.comment.id)).items.length, 0);
  assert.equal((await api.detail("8")).commentCount, 0);
  setToken(undefined);
  const missing = await mockRequest(
    new Request("https://mock.yellowtrip.example/api/v1/posts/999"),
  );
  assert.equal(missing.status, 404);
  S.ApiError.parse(await missing.json());
  console.log(operations.length + " contract operations; mock checks passed");
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
