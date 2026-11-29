import { RssCategory } from "../types/types";
import { firstSuccess } from "./firstSuccess";

// Service RSS riêng của Người 3 (không sửa service chung).
// Khác service chung ở chỗ: báo được feed nào lỗi, giữ lại mọi chủ đề của 1 bài,
// có cache, có tên tác giả, và tự thử proxy dự phòng khi proxy của Vite không có (ví dụ khi đã build).

export interface EventArticle {
    id: string;              // số sau chữ "d" trong link bài viết
    title: string;
    link: string;
    image: string;
    description: string;
    author: string;          // có thể rỗng nếu RSS không có
    pubDate: string | null;
    topics: string[];        // tên của mọi feed mà bài này xuất hiện
}

export interface FeedLoadResult {
    articles: EventArticle[];
    failedFeeds: string[];   // tên các feed không tải được
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

// Cách gọi RSS lần lượt: proxy của Vite (khi chạy npm run dev), rồi các proxy công cộng
const PROXY_URLS: ((rssUrl: string) => string)[] = [
    (url) => "/api-rss" + new URL(url).pathname,
    (url) => "https://corsproxy.io/?url=" + encodeURIComponent(url),
    (url) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(url),
    (url) => "https://proxy.cors.dev/" + url,
];

function looksLikeRss(text: string): boolean {
    return /<rss[\s>]|<channel[\s>]|<feed[\s>]/i.test(text);
}

async function fetchText(url: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        const response = await fetch(url, { credentials: "omit", signal: controller.signal });
        if (!response.ok) throw new Error("HTTP " + response.status);
        return await response.text();
    } finally {
        clearTimeout(timer);
    }
}

// .../nhan-dinh-c180-d443342.html -> "443342" (không có mã d... thì dùng link)
export function getArticleId(link: string): string {
    const match = link.match(/-d(\d+)(?:\.html)?(?:[?#].*)?$/);
    return match ? match[1] : link;
}

// Nâng ảnh thumbnail nhỏ thành ảnh lớn hơn
function getHighResImage(url: string): string {
    if (!url) return "";
    return url
        .replace(/\/resize_\d+x\d+\//g, "/resize_600x400/")
        .replace(/\/thumb_w\/\d+/g, "/thumb_w/800");
}

function textOf(item: Element, tag: string): string {
    return item.getElementsByTagName(tag)[0]?.textContent?.trim() || "";
}

// Đọc XML RSS thành danh sách bài. Trả về null nếu XML bị lỗi cú pháp.
export function parseEventFeed(xmlText: string, feed: RssCategory): EventArticle[] | null {
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, "text/xml");
    if (xml.querySelector("parsererror")) return null;

    const items = Array.from(xml.querySelectorAll("item"));
    const list: EventArticle[] = [];
    items.forEach((item) => {
        const link = textOf(item, "link");
        const title = textOf(item, "title");
        if (link === "" || title === "") return;

        const rawDescription = textOf(item, "description") || textOf(item, "content:encoded");
        const descDoc = parser.parseFromString(rawDescription, "text/html");
        const enclosure = item.getElementsByTagName("enclosure")[0]?.getAttribute("url") || "";
        const media = item.getElementsByTagName("media:content")[0]?.getAttribute("url") || "";
        const thumbnail = item.getElementsByTagName("media:thumbnail")[0]?.getAttribute("url") || "";
        const imageInDescription = descDoc.querySelector("img")?.getAttribute("src") || "";
        const time = Date.parse(textOf(item, "pubDate"));

        list.push({
            id: getArticleId(link),
            title,
            link,
            image: getHighResImage(enclosure || media || thumbnail || imageInDescription),
            description: (descDoc.body.textContent || "").replace(/\s+/g, " ").trim(),
            author: textOf(item, "dc:creator") || textOf(item, "author") || textOf(item, "creator"),
            pubDate: Number.isNaN(time) ? null : new Date(time).toISOString(),
            topics: [feed.name],
        });
    });
    return list;
}

async function downloadFeed(feed: RssCategory): Promise<EventArticle[]> {
    const attempts = PROXY_URLS.map(async (makeUrl) => {
        const text = await fetchText(makeUrl(feed.rss));
        if (!looksLikeRss(text)) throw new Error("không phải RSS");
        const list = parseEventFeed(text, feed);
        if (list === null) throw new Error("RSS lỗi cú pháp");
        return list;
    });
    try {
        return await firstSuccess(attempts);
    } catch (error) {
        throw new Error("Không tải được " + feed.name + " (" + (error instanceof Error ? error.message : String(error)) + ")");
    }
}

// Cache theo địa chỉ feed
const cache = new Map<string, { time: number; promise: Promise<EventArticle[]> }>();

function loadOneFeed(feed: RssCategory, force: boolean): Promise<EventArticle[]> {
    const cached = cache.get(feed.rss);
    if (!force && cached && Date.now() - cached.time < CACHE_TTL_MS) return cached.promise;
    const promise = downloadFeed(feed);
    promise.catch(() => cache.delete(feed.rss));   // lỗi thì không lưu, lần sau thử lại
    cache.set(feed.rss, { time: Date.now(), promise });
    return promise;
}

// Tải nhiều feed song song. Feed nào lỗi thì ghi vào failedFeeds, các feed còn lại vẫn dùng được.
// Bài nằm trong nhiều feed chỉ xuất hiện 1 lần nhưng giữ đủ các chủ đề (topics).
export async function loadEventFeeds(feeds: RssCategory[], force = false): Promise<FeedLoadResult> {
    const results = await Promise.allSettled(feeds.map((feed) => loadOneFeed(feed, force)));
    const merged = new Map<string, EventArticle>();
    const failedFeeds: string[] = [];

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            failedFeeds.push(feeds[index].name);
            return;
        }
        result.value.forEach((article) => {
            const existing = merged.get(article.id);
            if (!existing) {
                merged.set(article.id, { ...article, topics: [...article.topics] });
                return;
            }
            article.topics.forEach((topic) => {
                if (!existing.topics.includes(topic)) existing.topics.push(topic);
            });
            if (existing.author === "") existing.author = article.author;
            if (existing.image === "") existing.image = article.image;
        });
    });

    const articles = [...merged.values()].sort(
        (a, b) => (Date.parse(b.pubDate || "") || 0) - (Date.parse(a.pubDate || "") || 0)
    );
    return { articles, failedFeeds };
}
