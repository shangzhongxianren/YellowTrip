// Local preview fixtures. The order and contents of these arrays model admin settings.
export const cities = ["深圳", "广州"];
export const channels = ["周末去哪", "美食探店", "城市漫游", "住进风景"];
export const categories = [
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
];
const data: [
  number,
  string,
  string,
  string,
  string,
  number,
  string,
  string,
  number[],
  number[],
  number,
  number,
][] = [
  [
    0,
    "南头古城，藏在树荫里的咖啡馆",
    "小满在路上",
    "树下咖啡",
    "南山区南头古城中山南街 36 号",
    0.8,
    "最喜欢窗边那张小圆桌。下午三点，阳光穿过榕树叶，刚好落在黄色的遮阳篷上。",
    "冰拿铁的坚果香很浓，配刚出炉的可颂正好。想坐院子的话，建议工作日来。",
    [4, 1],
    [0, 1, 2],
    326,
    1.22,
  ],
  [
    1,
    "深圳早茶｜这一笼虾饺，值得我起个大早",
    "阿澄吃不饱",
    "悦来茶楼",
    "福田区深南大道 18 号二楼",
    2.3,
    "虾饺皮薄，虾仁弹牙。蛋挞还带着热气就端上桌了。",
    "早上九点前人少，记得点一壶普洱解腻。",
    [0],
    [1],
    218,
    1,
  ],
  [
    2,
    "一路向海，深圳最舒服的骑行路线",
    "海边阿屿",
    "海风单车驿站",
    "盐田区海景二路 8 号",
    3.5,
    "沿着栈道往东骑，拐过第一个弯就能看见整片海。",
    "傍晚来更凉快，沿途有几处可以停下来看日落。",
    [3, 8, 5],
    [0, 2],
    582,
    1.25,
  ],
  [
    4,
    "日落时分，整座城市都变成了粉色",
    "橙子汽水",
    "山顶观景台",
    "福田区红荔路 6030 号",
    1.2,
    "提前半小时上山，看天色从金黄慢慢变成粉紫。",
    "等到楼群亮灯再下山，可以一次收获两种风景。",
    [3, 9],
    [2, 0],
    170,
    1.1,
  ],
  [
    5,
    "躺在床上就能看海的周末民宿",
    "椰子",
    "白屿海景民宿",
    "大鹏新区海滨路 53 号",
    8.2,
    "窗外就是海，早上被浪声叫醒。",
    "一楼有早餐，出门走几步就到沙滩。",
    [2, 5],
    [3, 0],
    97,
    1.21,
  ],
  [
    6,
    "下班后，一起去巷子里吃烤串",
    "阿澄吃不饱",
    "巷尾炭火",
    "南山区桂庙路 21 号",
    0.5,
    "炭火烤过的牛肉串外焦里嫩，撒上孜然特别香。",
    "七点以后有夜市，适合边走边吃。",
    [0, 6],
    [1],
    122,
    1,
  ],
  [
    7,
    "红砖与光影，周末逛展好去处",
    "小满在路上",
    "红砖美术馆",
    "南山区华侨城创意园 6 栋",
    1.6,
    "拱门下的光影每隔一会儿就变个样子。",
    "看完展沿着水池散步，还能碰到小型市集。",
    [7, 1],
    [0, 2],
    91,
    1.15,
  ],
  [
    8,
    "躲进山林，沿着溪流散步",
    "山野小鹿",
    "绿谷森林公园",
    "罗湖区望桐路 15 号",
    4.2,
    "沿溪一路都是树荫，水声和鸟鸣让人慢慢放松下来。",
    "入口有补给站，穿双防滑鞋更方便。",
    [9, 3],
    [0],
    62,
    1.26,
  ],
  [
    3,
    "广州老城的慢早晨，从一杯咖啡开始",
    "小满在路上",
    "一隅咖啡",
    "越秀区东山口庙前西街 16 号",
    0.6,
    "推开木门，窗边有一束白色小花。",
    "吃完早餐，沿着老街一路走到公园。",
    [4, 0],
    [0, 1, 2],
    101,
    1.1,
  ],
];
export const posts = data.map(
  (
    [
      id,
      title,
      author,
      shop,
      address,
      km,
      intro,
      body,
      cats,
      tabs,
      likes,
      ratio,
    ],
    index,
  ) => ({
    id,
    title,
    author,
    shop,
    address,
    km,
    intro,
    body,
    cats,
    tabs,
    likes,
    ratio,
    city: index === 8 ? 1 : 0,
    stars: ["4.8", "4.7", "4.9"][index % 3],
    gallery: [
      [0, 3],
      [1, 6],
      [2, 4],
      [4, 2],
      [5, 2],
      [6, 1],
      [7, 4],
      [8, 2],
      [3, 0],
    ][index],
  }),
);
export type Post = (typeof posts)[number];
export type Rule = {
  city: number;
  tab: number;
  id: number;
  pin?: number;
  weight?: number;
};
export const rules: Rule[] = [
  { city: 0, tab: 1, id: 0, pin: 1 },
  { city: 0, tab: 1, id: 1, weight: 500 },
];
export const defaults = {
  rules,
  channels: channels.map((name, i) => ({
    name,
    ids: posts.filter((p) => p.tabs.includes(i)).map((p) => p.id),
  })),
};
export function rank(
  city: number,
  tab: number,
  following: string[],
  interests: number[],
  query: string,
  cat: number,
  config = defaults,
) {
  const policy = (p: Post) =>
    config.rules.find((r) => r.city === city && r.tab === tab && r.id === p.id);
  const score = (p: Post) =>
    p.likes +
    Math.max(0, 80 - posts.indexOf(p) * 10) +
    (interests.some((i) =>
      p.cats.some((c) => posts.find((x) => x.id === i)?.cats.includes(c)),
    )
      ? 100
      : 0) +
    (policy(p)?.weight ?? 0);
  return posts
    .filter(
      (p) =>
        (tab === 0 ? following.includes(p.author) : p.city === city) &&
        (tab < 3 || config.channels[tab - 3]?.ids.includes(p.id)) &&
        (cat < 0 || p.cats.includes(cat)) &&
        [p.title, p.shop, p.address, p.author].join("").includes(query),
    )
    .sort(
      (a, b) =>
        (policy(a)?.pin ?? Infinity) - (policy(b)?.pin ?? Infinity) ||
        (tab === 0 ? 0 : tab === 2 ? a.km - b.km : score(b) - score(a)),
    );
}
