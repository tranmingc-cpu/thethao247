import { firstSuccess } from "./firstSuccess";

// Tải HTML trang bài gốc của thethao247.
// Các nguồn được gọi song song, nguồn nào trả về trang bài hợp lệ trước thì dùng ngay.

const TIMEOUT_MS = 10000;
const CACHE_LIMIT = 60;

const PROXY_URLS: ((url: string) => string)[] = [
    (url) => {
        const u = new URL(url);
        return "/api-rss" + u.pathname + u.search;   // proxy của Vite, giữ cả query string
    },
    (url) => "https://corsproxy.io/?url=" + encodeURIComponent(url),
    (url) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(url),
    (url) => "https://proxy.cors.dev/" + url,
];

// Trang thử thách của Cloudflare (bị chặn, không phải bài báo)
const CHALLENGE_RE = /cf-chl|challenge-platform|Just a moment\.\.\.|Attention Required!/i;

const cache = new Map<string, Promise<string>>();

function isAllowedArticleUrl(value: string): boolean {
    try {
        const url = new URL(value);
        return (url.protocol === "https:" || url.protocol === "http:") && /(^|\.)thethao247\.vn$/i.test(url.hostname);
    } catch {
        return false;
    }
}

async function fetchText(url: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const response = await fetch(url, { credentials: "omit", signal: controller.signal });
        if (!response.ok) throw new Error("HTTP " + response.status);
        return await response.text();
    } finally {
        clearTimeout(timer);
    }
}

async function attempt(makeUrl: (url: string) => string, url: string): Promise<string> {
    const text = await fetchText(makeUrl(url));
    if (CHALLENGE_RE.test(text)) throw new Error("bị trang chống bot chặn");
    if (text.length < 1000 || !/<html[\s>]|<body[\s>]/i.test(text)) throw new Error("không phải trang bài viết");
    return text;
}

export function fetchArticleHtml(url: string): Promise<string> {
    if (!isAllowedArticleUrl(url)) {
        return Promise.reject(new Error("Địa chỉ bài viết không hợp lệ"));
    }
    const cached = cache.get(url);
    if (cached) return cached;

    const promise = firstSuccess(PROXY_URLS.map((make) => attempt(make, url))).catch((error: unknown) => {
        throw new Error("Không tải được bài viết (" + (error instanceof Error ? error.message : String(error)) + ")");
    });

    promise.catch(() => cache.delete(url));
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(url, promise);
    return promise;
}
