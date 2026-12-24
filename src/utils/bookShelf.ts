import type { CollectionEntry } from "astro:content";
import type { Multilingual } from "@/i18n";

export const shelfTopics = [
  { id: "growth", label: { en: "Growth", "zh-cn": "成长" } },
  { id: "biography", label: { en: "Biography", "zh-cn": "传记" } },
  { id: "business", label: { en: "Business", "zh-cn": "商业" } },
  { id: "life", label: { en: "Life", "zh-cn": "生活" } },
] as const satisfies readonly { id: string; label: Multilingual }[];

type Topic = (typeof shelfTopics)[number]["id"];
type Spine = [
  slug: string, topic: Topic, binding: string, cap: string,
  zhAuthor: string, enAuthor: string, enTitle?: string,
];

// Both locales share the same shelf order and colours. Titles default to the MDX title without its subtitle.
const spines: Spine[] = [
  ["ted-talks-reread", "growth", "#f4ecde", "#b63220", "安德森", "Anderson", "TED Talks · Re-read"],
  ["cognitive-awakening", "growth", "#245864", "#ebc678", "周岭", "Zhou Ling"],
  ["how-to-read-a-book", "growth", "#efe8d8", "#a72e27", "艾德勒等", "Adler"],
  ["make-time-your-friend", "growth", "#9a3223", "#edd9b8", "李笑来", "Li Xiaolai"],
  ["chaishang", "growth", "#e3b258", "#203e4c", "笛子", "Dizi"],
  ["10x-is-easier-than-2x", "growth", "#354560", "#deb87d", "沙利文等", "Sullivan"],
  ["ted-talks", "growth", "#e9e3d8", "#b42a1d", "安德森", "Anderson"],

  ["van-gogh-the-life", "biography", "#325374", "#edbb52", "奈菲等", "Naifeh", "Van Gogh: The Life"],
  ["becoming-steve-jobs", "biography", "#26282a", "#dedbd4", "施兰德等", "Schlender"],
  ["just-for-fun", "biography", "#c85227", "#2b3029", "托瓦兹等", "Torvalds"],
  ["source-code-bill-gates", "biography", "#dfd4b8", "#354e58", "比尔·盖茨", "Gates"],
  ["steve-jobs-biography", "biography", "#f0efea", "#343536", "艾萨克森", "Isaacson"],

  ["hacking-growth", "business", "#b02e24", "#f0ddba", "埃利斯等", "Ellis"],
  ["build", "business", "#eee2ca", "#263543", "法德尔", "Fadell"],
  ["the-effective-executive", "business", "#273a57", "#debf86", "德鲁克", "Drucker", "Effective Executive"],
  ["xiaomi-entrepreneurial-thinking", "business", "#f1e7d8", "#af4619", "雷军等", "Lei Jun", "Xiaomi Thinking"],
  ["almanack-of-naval-reading-notes", "business", "#233330", "#dfd7bf", "乔根森", "Jorgenson", "The Almanack of Naval"],

  ["conquest-of-happiness-reading-notes", "life", "#484379", "#e4c788", "罗素", "Russell", "Conquest of Happiness"],
  ["finite-and-infinite-games", "life", "#c8e0de", "#254943", "卡斯", "Carse", "Finite & Infinite Games"],
  ["thinking-fast-and-slow-reading-notes", "life", "#efe7d6", "#891e1c", "卡尼曼", "Kahneman", "Thinking, Fast & Slow"],
  ["power-of-now-reading-notes", "life", "#9c4a24", "#efe2ba", "托利", "Tolle"],
  ["growing-old-over-food", "life", "#f3e5c7", "#9b3925", "陈晓卿", "Chen"],
  ["wisdom-of-life-reading-notes", "life", "#303854", "#efd2a1", "叔本华", "Schopenhauer"],
  ["the-road-less-traveled", "life", "#ae3525", "#f5ebd6", "派克", "Peck"],
];

function inferTopic(tags: string[] = []): Topic {
  const keywords = tags.join(" ");
  if (/传记|自传|回忆录|biography|memoir/i.test(keywords)) return "biography";
  if (tags.some(tag => /^(管理|management)$/i.test(tag)) ||
    /商业|创业|产品|营销|财富|投资|business|entrepreneur|products?\b|marketing|wealth|invest/i.test(keywords)) return "business";
  if (/生活|哲学|心理|幸福|美食|随笔|\blife\b|philosophy|psychology|happiness|food|essay/i.test(keywords)) return "life";
  return "growth";
}

function ink(hex: string) {
  const rgb = parseInt(hex.slice(1), 16);
  const brightness = 0.299 * (rgb >> 16) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255);
  return brightness > 145 ? "#26251e" : "#fffbef";
}

function shorten(text: string, limit: number) {
  const chars = Array.from(text);
  return chars.length > limit ? chars.slice(0, limit - 1).join("").trimEnd() + "…" : text;
}

export function getShelfDesign(book: CollectionEntry<"books">) {
  const [locale, ...path] = book.id.split("/");
  const slug = path.join("/");
  const en = locale === "en";
  const order = spines.findIndex(([id]) => id === slug);
  const spine = spines[order];
  const [, topic, , , zhAuthor, enAuthor, enTitle] = spine ?? [];
  const { title, author = "", tags } = book.data;
  const mainTitle = title.split(/[:：]/)[0].trim().replace("（重读）", "·重读");
  const firstAuthor = author.replace(/^\[.+?\]\s*/, "").split(/\s+(?:and|&)\s+|[/、(（]/)[0].trim();

  // New books sort first in their topic and reuse a stable palette in both languages.
  const seed = Array.from(slug).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const [, , binding, cap] = spine ?? spines[seed % spines.length];
  return {
    topic: topic ?? inferTopic(tags),
    order,
    label: en && enTitle ? enTitle : shorten(mainTitle, en ? 23 : 9),
    author: (en ? enAuthor : zhAuthor) ?? shorten(firstAuthor, en ? 12 : 5),
    binding,
    cap,
    print: ink(binding),
    capink: ink(cap),
  };
}
