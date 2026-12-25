const fs = require("node:fs");
const { outline, art, category, paths, brand } = require("./icons.cjs");
process.chdir(__dirname);
const save = (file, data) => fs.writeFileSync(file, data);
const json = (file, data) => save(file, JSON.stringify(data, null, 2) + "\n");
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
for (const k in paths)
  save("../assets/icons/" + k + ".svg", svg(24, 24, outline(k)));
for (const k in art)
  save("../assets/icons/" + k + ".svg", svg(40, 40, category(k)));
save("../assets/brand/yellow-trip.svg", svg(100, 100, brand));
const themes = {
  light: {
    canvas: "#F3F4F6",
    surface: "#FFFFFF",
    ink: "#17191D",
    danger: "#BF252F",
    sub: "#616670",
    muted: "#696D76",
    soft: "#F5F6F8",
    line: "#E9EBEE",
    gold: "#935900",
    sky: "#FFF9E9",
    horizon: "#FFE2A6",
    water: "#FFECC6",
    ridge: "#F8CB8C",
    city: "#EEA755",
    shore: "#BD6E36",
  },
  dark: {
    canvas: "#0D0E11",
    surface: "#1B1D21",
    ink: "#F8F8FA",
    danger: "#FF8187",
    sub: "#C2C4CB",
    muted: "#AAAEB7",
    soft: "#292C32",
    line: "#373A40",
    gold: "#FDD803",
    sky: "#232B43",
    horizon: "#A26A59",
    water: "#333D56",
    ridge: "#52536A",
    city: "#33394F",
    shore: "#1B2032",
  },
};
const base = {
  overlay: "#00000099",
  yellow: "#FDD803",
  black: "#121316",
  white: "#FFFFFF",
  red: "#F0444B",
  orange: "#FFAD0A",
};
const type = {
  title: [26, 700, 36],
  action: [16, 700, 23],
  micro: [10, 500, 14],
  caption: [12, 400, 17],
  meta: [13, 400, 18],
  label: [14, 500, 20],
  card: [15, 600, 21],
  body: [16, 400, 25],
  tab: [16, 500, 22],
  active: [19, 700, 26],
  headline: [20, 700, 28],
};
json("tokens.json", {
  unit: "logical px",
  frame: [390, 844],
  safeArea: { top: 44, bottom: 34 },
  base,
  themes,
  font: "Inter, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif",
  typeColumns: ["size", "weight", "lineHeight"],
  type,
  space: [4, 8, 12, 16, 20, 24, 32],
  radius: { card: 10, media: 8, pill: 99 },
  minTarget: 44,
});
const atlas = fs.readFileSync("../assets/photos/travel.png").toString("base64");
let theme, colors, tree, stack, markup, defs, seen, photoused;
function group(id, component, props, draw) {
  const node = { id, component, ...props, children: [] };
  stack.push(node);
  let last = stack;
  stack = node.children;
  markup += '<g id="' + id + '" data-component="' + component + '">';
  draw();
  markup += "</g>";
  stack = last;
}
function add(node, s) {
  stack.push(node);
  markup += s;
}
function rect(x, y, w, h, r, fill, stroke = "none", sw = 1) {
  add(
    { kind: "box", x, y, w, h, r, fill, stroke, sw },
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${colors[fill]}" stroke="${colors[stroke] || stroke}" stroke-width="${sw}"/>`,
  );
}
function txt(text, x, y, style = "label", color = "ink", align = "start") {
  const [size, weight] = type[style];
  add(
    { kind: "text", text, x, centerY: y, style, color, align },
    `<text x="${x}" y="${y + size * 0.34}" font-size="${size}" font-weight="${weight}" fill="${colors[color]}" text-anchor="${align}">${text}</text>`,
  );
}
function icon(name, x, y, size, color = "ink", fill = "none") {
  const cat = !!art[name],
    scale = size / (cat ? 40 : 24);
  const uri = "../assets/icons/" + name + ".svg";
  add(
    {
      kind: "icon",
      name,
      uri,
      x,
      y,
      size,
      color: cat ? "original" : color,
      fill,
    },
    `<g data-icon="${name}" transform="translate(${x} ${y}) scale(${scale})">${cat ? category(name) : outline(name, colors[color], colors[fill])}</g>`,
  );
}
function photo(tile, x, y, w, h, r = 0) {
  photoused = true;
  const id = "crop" + ++seen,
    side = Math.max(w, h) * 1.018;
  defs += `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`;
  add(
    {
      kind: "image",
      uri: "../assets/photos/travel.png",
      tile,
      grid: [3, 3],
      fit: "cover",
      x,
      y,
      w,
      h,
      r,
    },
    `<g clip-path="url(#${id})"><use xlink:href="#atlas" transform="translate(${x + w / 2 - ((tile % 3) + 0.5) * side} ${y + h / 2 - (Math.floor(tile / 3) + 0.5) * side}) scale(${side / 418})"/></g>`,
  );
}
function status() {
  group("system-status", "SystemStatus", { systemManaged: true }, () => {
    txt("9:41", 48, 23, "card", "ink", "middle");
    for (let i = 0; i < 4; i++)
      rect(299 + i * 4.5, 26 - i * 2.6, 3.3, 4 + i * 2.6, 1, "ink");
    rect(342, 18, 23, 11, 3, "surface", "ink");
    rect(344, 20, 18, 7, 1.5, "ink");
    rect(366.5, 21, 1.7, 5, 1, "ink");
    add(
      { kind: "systemWifi" },
      `<path d="M321 21q7-6 14 0m-11 3q4-3.5 8 0m-5 3h2" fill="none" stroke="${colors.ink}" stroke-width="2.3" stroke-linecap="round"/>`,
    );
  });
}
function bottom(h) {
  group("home-indicator", "SystemIndicator", { systemManaged: true }, () =>
    rect(128, h - 13, 134, 5, 3, "ink"),
  );
}
function splash() {
  const { wordmark } = require("./launch.cjs");
  const mark = wordmark(colors.ink);
  const name = "../assets/brand/wordmark-" + theme + ".svg";
  save(name, svg(230, 44, "<title>Yellow Trip</title>" + mark));
  group(
    "brand-lockup",
    "LaunchIdentity",
    { align: "center", anchorY: 0.413, accessibilityLabel: "Yellow Trip" },
    () => {
      add(
        {
          kind: "vector",
          uri: "../assets/brand/yellow-trip.svg",
          x: 147,
          y: 270,
          w: 96,
          h: 96,
        },
        '<g transform="translate(147 270) scale(.96)">' + brand + "</g>",
      );
      add(
        {
          kind: "vector",
          uri: name,
          text: "Yellow Trip",
          x: 103,
          y: 387,
          w: 184,
          h: 35.2,
        },
        '<g transform="translate(103 387) scale(.8)">' + mark + "</g>",
      );
    },
  );
  const uri = "../assets/brand/shenzhen-" + theme + ".svg";
  const scene = fs
    .readFileSync(uri, "utf8")
    .replace(/^<svg[^>]*>|<\/svg>$/g, "");
  group(
    "coast",
    "LaunchIllustration",
    { anchor: "bottom", resize: "fitWidth" },
    () => {
      add(
        { kind: "vector", uri, x: 0, y: 514, w: 390, h: 330 },
        '<g transform="translate(0 514)">' + scene + "</g>",
      );
      icon("plane", 182, 547, 25, "ink", "yellow");
    },
  );
}
function home() {
  rect(0, 0, 390, 1643, 0, "canvas");
  rect(0, 0, 390, 277, 0, "surface");
  status();
  group(
    "channels",
    "ChannelTabs",
    {
      layout: "horizontal-scroll",
      fixed: ["关注", "当前定位城市", "附近"],
      append: "admin.channels",
      active: "city",
    },
    () => {
      txt("关注", 14, 65, "tab", "sub");
      icon("pin", 65, 56, 17);
      txt("深圳", 84, 64, "active");
      icon("down", 124, 58, 13);
      rect(89, 80, 27, 4, 2, "yellow");
      ["附近", "周末去哪", "美食探店", "热门"].forEach((s, i) =>
        txt(s, [151, 197, 274, 350][i], 65, "tab", "sub"),
      );
    },
  );
  group(
    "city-search",
    "SearchBar",
    { bounds: [12, 93, 366, 40], action: "searchInCity" },
    () => {
      rect(12, 93, 366, 40, 20, "surface", "yellow", 2);
      txt("南头古城  咖啡", 30, 113, "label", "muted");
      rect(303, 96, 72, 34, 17, "yellow");
      txt("搜索", 339, 113, "card", "black", "middle");
    },
  );
  group(
    "quick-links",
    "CategoryGrid",
    { columns: 5, rows: 2, source: "admin.shortcuts" },
    () => {
      Object.keys(art).forEach((k, i) => {
        let x = 39 + 78 * (i % 5),
          y = 143 + 64 * Math.floor(i / 5);
        group("category-" + k, "Shortcut", { action: "filter:" + k }, () => {
          icon(k, x - 19, y, 38);
          txt(
            [
              "美食",
              "休闲玩乐",
              "酒店民宿",
              "景点游玩",
              "咖啡茶饮",
              "周末出游",
              "夜宵",
              "艺术展览",
              "骑行",
              "户外徒步",
            ][i],
            x,
            y + 49,
            "meta",
            "ink",
            "middle",
          );
        });
      });
    },
  );
  group(
    "feed",
    "MasonryFeed",
    {
      columns: 2,
      inset: 8,
      gap: 8,
      placement: "shortestColumn",
      priority: ["pin", "weightedScore"],
    },
    () => {
      [
        [
          0,
          8,
          285,
          217,
          "南头古城，藏在树荫",
          "里的咖啡馆",
          "小满在路上",
          "326",
          "南头古城",
        ],
        [
          1,
          199,
          285,
          180,
          "深圳早茶｜这笼虾饺",
          "值得我起个大早",
          "阿澄吃不饱",
          "218",
          "福田中心区",
        ],
        [
          2,
          199,
          554,
          232,
          "一路向海",
          "深圳骑行路线",
          "海边阿屿",
          "582",
          "盐田海滨",
        ],
        [
          4,
          8,
          591,
          197,
          "日落时分",
          "整座城市都变粉了",
          "橙子汽水",
          "170",
          "莲花山",
        ],
        [
          5,
          8,
          877,
          228,
          "推开窗就是海，这家",
          "民宿适合慢慢住",
          "一颗椰子",
          "97",
          "大鹏半岛",
        ],
        [
          6,
          199,
          875,
          185,
          "下班后，一起去巷子",
          "里吃炭火烤串",
          "阿澄吃不饱",
          "122",
          "桂庙路",
        ],
        [
          7,
          199,
          1149,
          230,
          "从红砖到光影，周末",
          "逛展好去处",
          "小满在路上",
          "91",
          "华侨城",
        ],
        [
          8,
          8,
          1194,
          183,
          "躲进山林，沿着溪流",
          "散步的半日路线",
          "山野小鹿",
          "62",
          "梧桐山",
        ],
      ].forEach(([tile, x, y, h, a, b, author, n, place]) => {
        group(
          "post-" + tile,
          "PostCard",
          {
            key: tile,
            action: "openDetail",
            sharedElement: "cover-" + tile,
            bounds: [x, y, 183, h + 81],
          },
          () => {
            rect(x, y, 183, h + 81, 10, "surface");
            photo(tile, x, y, 183, h, 9);
            rect(x + 7, y + h - 28, 31 + place.length * 12, 21, 10, "overlay");
            icon("pin", x + 13, y + h - 24, 13, "white");
            txt(place, x + 29, y + h - 18, "caption", "white");
            txt(a, x + 9, y + h + 18, "card");
            txt(b, x + 9, y + h + 39, "card");
            photo((tile + 4) % 9, x + 9, y + h + 54, 19, 19, 10);
            txt(author, x + 33, y + h + 64, "caption", "sub");
            icon("heart", x + 130, y + h + 56, 16, "sub");
            txt(n, x + 150, y + h + 64, "caption", "sub");
          },
        );
      });
    },
  );
  group(
    "end-of-feed",
    "FeedEnd",
    { state: "exhausted", condition: "hasNextPage === false" },
    () => endLabel(1526),
  );
  group(
    "main-tabs",
    "TabBar",
    {
      pinned: "bottom",
      selected: "home",
      badge: { value: 3, hideAt: 0, max: "99+" },
    },
    () => {
      rect(0, 1560, 390, 83, 0, "surface");
      rect(0, 1560, 390, 1, 0, "line");
      ["home", "message", "user"].forEach((k, i) => {
        const x = 65 + i * 130;
        icon(k, x - 12, 1567, 24, i ? "sub" : "ink", i ? "none" : "yellow");
        txt(
          ["首页", "消息", "我的"][i],
          x,
          1602,
          "caption",
          i ? "sub" : "ink",
          "middle",
        );
      });
      rect(199, 1563, 18, 18, 9, "red", "surface", 1.5);
      txt("3", 208, 1572, "caption", "white", "middle");
    },
  );
  bottom(1643);
}

function endLabel(y, label = "暂无更多") {
  rect(113, y, 39, 1, 0, "line");
  rect(238, y, 39, 1, 0, "line");
  txt(label, 195, y, "meta", "sub", "middle");
}
function reaction(x, y, liked, n) {
  icon("heart", x, y - 8, 16, liked ? "red" : "sub", liked ? "red" : "none");
  txt(n, x + 21, y, "caption", liked ? "danger" : "sub");
}
function comment(
  id,
  name,
  tile,
  y,
  lines,
  time,
  likes,
  liked,
  state = "leaf",
  parent = null,
) {
  const nested = parent !== null,
    x = nested ? 58 : 16,
    size = nested ? 25 : 34,
    tx = nested ? 92 : 60;
  group(
    id,
    nested ? "Reply" : "Comment",
    { parent, liked, state, actions: ["like", "reply"] },
    () => {
      photo(tile, x, y, size, size, size / 2);
      txt(name, tx, y + 11, nested ? "label" : "card", "sub");
      if (name === "小满在路上") {
        rect(tx + 78, y + 2, 34, 18, 5, "yellow");
        txt("作者", tx + 95, y + 11, "caption", "black", "middle");
      }
      reaction(333, y + 11, liked, likes);
      lines.forEach((line, i) => txt(line, tx, y + 39 + i * 23, "label"));
      const meta = y + 68 + (lines.length - 1) * 23;
      txt(time, tx, meta, "caption", "muted");
      txt("回复", tx + 103, meta, "meta", "sub");
      if (state === "collapsed" || state === "expanded") {
        rect(tx, meta + 29, 18, 1, 0, "line");
        txt(
          state === "collapsed" ? "展开 2 条回复" : "收起回复",
          tx + 26,
          meta + 29,
          "meta",
          "sub",
        );
        let rot = state === "collapsed" ? 0 : 180,
          cx = tx + (rot ? 87 : 112);
        group(
          id + "-disclosure",
          "ThreadToggle",
          { action: "toggleReplies", rotation: rot },
          () => {
            markup +=
              '<g transform="rotate(' +
              rot +
              " " +
              cx +
              " " +
              (meta + 29) +
              ')">';
            icon("down", cx - 6, meta + 23, 12, "sub");
            markup += "</g>";
          },
        );
      }
    },
  );
}
function detail() {
  status();
  group("detail-header", "AuthorBar", { pinned: "top" }, () => {
    icon("back", 12, 59, 23);
    photo(4, 48, 53, 36, 36, 18);
    txt("小满在路上", 94, 62, "card");
    txt("深圳 · 本地体验官", 94, 81, "caption", "sub");
    group(
      "follow",
      "FollowButton",
      { state: "notFollowing", action: "toggleFollow" },
      () => {
        rect(255, 55, 74, 31, 16, "yellow");
        icon("plus", 267, 63, 14, "black");
        txt("关注", 286, 71, "label", "black");
      },
    );
    group(
      "share",
      "ShareButton",
      {
        label: "分享",
        hitBox: [338, 48, 48, 46],
        action: "openSystemShare",
        payload: ["title", "deepLink", "cover"],
      },
      () => icon("share", 350, 57, 25),
    );
  });
  group(
    "gallery",
    "MediaCarousel",
    { sharedElement: "cover-0", index: 0, media: [0, 3], gesture: "swipe" },
    () => {
      photo(0, 0, 98, 390, 390);
      rect(334, 112, 42, 24, 12, "overlay");
      txt("1/2", 355, 124, "meta", "white", "middle");
      rect(184, 498, 14, 5, 3, "yellow");
      rect(202, 498, 5, 5, 3, "line");
    },
  );
  group("review", "ArticleBody", { layout: "vertical" }, () => {
    txt("南头古城，藏在树荫里的咖啡馆", 16, 534, "headline");
    txt("沿着中山南街走，拐过老榕树就能看见这家小店。", 16, 574, "body");
    txt("最喜欢靠窗的圆桌，下午三点阳光刚好落在黄色", 16, 600, "body");
    txt("的遮阳篷上，连影子都在跟着树叶晃。", 16, 626, "body");
    txt("点了冰拿铁和刚出炉的可颂。咖啡有淡淡的坚果", 16, 668, "body");
    txt("香，坐在院子里，慢慢喝完一整个下午。", 16, 694, "body");
    txt("作者评分", 16, 736, "label", "sub");
    for (let i = 0; i < 5; i++)
      icon("star", 82 + i * 19, 727, 17, "orange", "orange");
    txt("很推荐", 186, 736, "label", "gold");
  });
  group(
    "merchant",
    "MerchantCard",
    { action: "openMerchant", shop: "树下咖啡" },
    () => {
      rect(16, 758, 358, 102, 12, "soft");
      photo(3, 26, 770, 60, 60, 8);
      txt("树下咖啡", 97, 782, "card");
      icon("star", 169, 774, 15, "orange", "orange");
      txt("4.8", 189, 782, "label", "gold");
      txt("800 m", 340, 782, "meta", "sub", "end");
      icon("next", 347, 775, 14, "sub");
      txt("咖啡厅  ·  人均 ¥42", 97, 811, "meta", "sub");
      icon("pin", 26, 836, 14, "sub");
      txt("深圳市南山区南头古城中山南街 36 号", 46, 843, "meta", "sub");
    },
  );
  txt("12 月 8 日  ·  发布于广东", 16, 888, "meta", "muted");
  rect(0, 914, 390, 8, 0, "canvas");
  group(
    "comments",
    "CommentList",
    {
      total: 8,
      roots: 4,
      visibleReplies: 2,
      hiddenReplies: 2,
      state: "exhausted",
      order: "hot",
      maxIndent: 1,
    },
    () => {
      txt("评论 8", 16, 954, "active");
      txt("按热度", 318, 954, "meta", "sub");
      icon("down", 360, 947, 13, "sub");
      comment(
        "c1",
        "晚风微甜",
        2,
        988,
        ["周末想带朋友去，下午三点还能坐到窗边吗？"],
        "昨天  14:20",
        "28",
        true,
        "expanded",
      );
      comment(
        "c1-r1",
        "小满在路上",
        4,
        1106,
        ["三点人有点多，建议两点前来。", "院子里的座位也很舒服。"],
        "昨天  14:35",
        "12",
        false,
        "leaf",
        "c1",
      );
      comment(
        "c1-r2",
        "晚风微甜",
        2,
        1222,
        ["回复 小满在路上：谢谢，准备早点出门！"],
        "昨天  14:46",
        "3",
        true,
        "leaf",
        "c1",
      );
      rect(60, 1318, 314, 1, 0, "line");
      comment(
        "c2",
        "阿澄吃不饱",
        1,
        1338,
        ["他家的可颂值得试试，外皮特别酥。", "早上去还有刚烤好的肉桂卷。"],
        "昨天  11:30",
        "16",
        false,
        "collapsed",
      );
      rect(60, 1483, 314, 1, 0, "line");
      comment(
        "c3",
        "周末在路上",
        8,
        1504,
        ["从中山公园地铁站走过去也很方便，沿途有", "不少好逛的小店。"],
        "前天  18:09",
        "6",
        false,
      );
      rect(60, 1619, 314, 1, 0, "line");
      comment(
        "c4",
        "橙子汽水",
        0,
        1640,
        ["喜欢这种有树荫的小院，已收藏！"],
        "前天  09:16",
        "2",
        false,
      );
      endLabel(1752, "暂无更多评论");
    },
  );
  group(
    "detail-actions",
    "ActionBar",
    {
      pinned: "bottom",
      actions: ["reply", "toggleLike", "toggleSave", "jumpToComments"],
      liked: true,
      saved: true,
    },
    () => {
      rect(0, 1790, 390, 1, 0, "line");
      rect(14, 1802, 151, 38, 19, "soft");
      icon("edit", 27, 1813, 16, "sub");
      txt("说点什么…", 51, 1821, "meta", "sub");
      icon("heart", 182, 1810, 23, "red", "red");
      txt("327", 210, 1821, "meta");
      icon("star", 252, 1810, 23, "yellow", "yellow");
      txt("131", 280, 1821, "meta");
      icon("message", 324, 1810, 23);
      txt("8", 353, 1821, "meta");
    },
  );
  bottom(1884);
}
function states() {
  const panel = (id, title, y, h, fn) =>
    group(id, "CommentVariant", { state: id }, () => {
      rect(12, y, 366, h, 14, "surface");
      txt(title, 28, y + 24, "card");
      fn(y);
    });
  panel("loading", "加载中", 16, 142, (y) => {
    for (let i = 0; i < 2; i++) {
      rect(28, y + 48 + i * 44, 30, 30, 15, "soft");
      rect(69, y + 49 + i * 44, 72, 10, 5, "soft");
      rect(69, y + 66 + i * 44, i ? 192 : 258, 10, 5, "soft");
    }
  });
  panel("empty", "评论 0", 170, 170, (y) => {
    icon("message", 178, y + 44, 34, "sub");
    txt("还没有评论，来聊聊你的体验吧", 195, y + 99, "label", "sub", "middle");
    rect(149, y + 121, 92, 32, 16, "yellow");
    txt("写评论", 195, y + 137, "label", "black", "middle");
  });
  panel("error", "加载失败", 352, 114, (y) => {
    txt("评论未能加载", 28, y + 74, "label", "sub");
    rect(275, y + 55, 84, 36, 18, "soft");
    txt("重新加载", 317, y + 73, "meta", "ink", "middle");
  });
  panel("composing", "回复 晚风微甜", 478, 158, (y) => {
    txt("取消", 326, y + 24, "meta", "sub");
    rect(28, y + 47, 330, 54, 10, "soft");
    txt("下周一起去吧！", 42, y + 72, "label");
    rect(142, y + 62, 2, 20, 1, "gold");
    txt("7 字", 30, y + 128, "caption", "sub");
    rect(286, y + 112, 72, 32, 16, "yellow");
    txt("发送", 322, y + 128, "label", "black", "middle");
  });
  panel("pending", "发送中", 648, 106, (y) => {
    txt("下周一起去吧！", 28, y + 68, "label");
    txt("正在发送…", 344, y + 68, "caption", "sub", "end");
  });
  panel("failed", "发送失败", 766, 108, (y) => {
    txt("下周一起去吧！", 28, y + 68, "label");
    txt("未发送", 244, y + 68, "caption", "danger");
    txt("重试", 321, y + 68, "label");
  });
  panel("sent", "已发布", 886, 124, (y) => {
    txt("我  回复  晚风微甜", 28, y + 58, "meta", "sub");
    txt("下周一起去吧！", 28, y + 91, "label");
    reaction(311, y + 59, false, "0");
  });
}
function auth(id) {
  require("./auth.cjs")(id, {
    theme,
    colors,
    status,
    bottom,
    group,
    rect,
    icon,
    txt,
    add,
    brand,
  });
}
const manifest = {
  project: "Yellow Trip",
  formatVersion: 1,
  tokens: "tokens.json",
  coordinateSpace: "absolute, top-left, 390 logical px; text uses centerY",
  screens: [],
  rules: {
    navigation:
      "Only home / messages / profile. No publish action. Unread badge hidden at 0.",
    theme: "Follow system or saved preference. No in-page theme control.",
    transition: {
      from: "home/post-0",
      to: "detail/gallery",
      key: "cover-0",
      durationMs: 320,
      reverse: "preserveScroll",
      reducedMotion: "crossfade",
    },
    layout:
      "Full scroll captures show pinned bottom bars once. In a viewport anchor bars to the safe area, reserve matching content padding. System status and indicator are mock layers.",
    comments:
      "Replies nest one visual level. Keep drafts on network errors. Collapsed replies still count. Blocked authors are filtered; prevent replies.",
    share:
      "Use native share sheet. Cancel returns to detail without scrolling.",
    launch:
      "No artificial delay. Center brand independently from bottom art. Match system launch background before content is ready.",
  },
};
for (theme of ["light", "dark"]) {
  colors = { ...base, ...themes[theme] };
  for (const [id, title, h, draw] of [
    ["launch", "启动屏", 844, splash],
    ["home", "首页", 1643, home],
    ["detail", "详情页", 1884, detail],
    ["comments", "评论状态", 1026, states],
    ["welcome", "登录入口", 844, () => auth("welcome")],
    ["login", "手机号登录", 844, () => auth("login")],
    ["country", "国家与地区", 844, () => auth("country")],
    ["email", "邮箱登录", 844, () => auth("email")],
    ["send-sms", "短信发送中", 844, () => auth("send-sms")],
    ["verify", "短信倒计时", 844, () => auth("verify")],
    ["send-email", "邮件发送中", 844, () => auth("send-email")],
    ["verify-email", "邮箱倒计时", 844, () => auth("verify-email")],
    ["consent", "协议确认", 844, () => auth("consent")],
    ["invalid", "验证码错误", 844, () => auth("invalid")],
    ["exit", "返回确认", 844, () => auth("exit")],
    ["register", "注册资料", 844, () => auth("register")],
    ["failed", "发送失败", 844, () => auth("failed")],
    ["resend", "重新发送", 844, () => auth("resend")],
    ["expired", "验证码过期", 844, () => auth("expired")],
    ["checking", "验证中", 844, () => auth("checking")],
  ]) {
    tree = [];
    stack = tree;
    markup = "";
    defs = "";
    seen = 0;
    photoused = false;
    const file = "screens/" + id + "-" + theme;
    rect(0, 0, 390, h, 0, id === "comments" ? "canvas" : "surface");
    draw();
    const label = title + " · " + (theme === "light" ? "浅色" : "深色");
    const head =
      "<title>" +
      label +
      "</title><defs>" +
      defs +
      (photoused
        ? '<image id="atlas" width="1254" height="1254" xlink:href="data:image/png;base64,' +
          atlas +
          '"/>'
        : "") +
      "</defs>";
    save(
      file + ".svg",
      svg(
        390,
        h,
        head +
          '<g font-family="Inter, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif">' +
          markup +
          "</g>",
      ),
    );
    json(file + ".json", {
      id,
      theme,
      label,
      width: 390,
      height: h,
      layers: tree,
    });
    manifest.screens.push({
      id,
      theme,
      label,
      width: 390,
      height: h,
      svg: file + ".svg",
      layers: file + ".json",
    });
  }
}
manifest.assetBase = ".";
manifest.pathResolution =
  "All SVG and JSON references including nested uri fields resolve relative to this manifest.";
manifest.components = "components.json";
manifest.handoff = "README.md";
json("manifest.json", manifest);
