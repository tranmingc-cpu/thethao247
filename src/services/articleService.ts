import { firstSuccess } from "./firstSuccess";

const TIMEOUT_MS = 10000;
const CACHE_LIMIT = 60;

const PROXY_URLS: ((url: string) => string)[] = [
    (url) => {
        const u = new URL(url);
        return "/api-rss" + u.pathname + u.search;
    },
    (url) => "https://corsproxy.io/?url=" + encodeURIComponent(url),
    (url) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(url),
    (url) => "https://proxy.cors.dev/" + url,
];

const CHALLENGE_RE = /cf-chl|challenge-platform|Just a moment\.\.\.|Attention Required!/i;

const cache = new Map<string, Promise<string>>();
const LS_ARTICLES_KEY = "cached_articles_html";
const LS_ARTICLES_LIMIT = 20;

function getLocalArticleHtml(url: string): string | null {
    try {
        const raw = localStorage.getItem(LS_ARTICLES_KEY);
        if (!raw) return null;
        const map: Record<string, string> = JSON.parse(raw);
        return map[url] || null;
    } catch {
        return null;
    }
}

function saveLocalArticleHtml(url: string, html: string): void {
    try {
        const raw = localStorage.getItem(LS_ARTICLES_KEY);
        const map: Record<string, string> = raw ? JSON.parse(raw) : {};
        delete map[url];
        map[url] = html;
        const keys = Object.keys(map);
        if (keys.length > LS_ARTICLES_LIMIT) {
            for (let i = 0; i < keys.length - LS_ARTICLES_LIMIT; i++) {
                delete map[keys[i]];
            }
        }
        localStorage.setItem(LS_ARTICLES_KEY, JSON.stringify(map));
    } catch {
    }
}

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
    const localHtml = getLocalArticleHtml(url);
    if (localHtml) return Promise.resolve(localHtml);

    const cached = cache.get(url);
    if (cached) return cached;

    const promise = firstSuccess(PROXY_URLS.map((make) => attempt(make, url)))
        .then((html) => {
            saveLocalArticleHtml(url, html);
            return html;
        })
        .catch((error: unknown) => {
            throw new Error("Không tải được bài viết (" + (error instanceof Error ? error.message : String(error)) + ")");
        });

    promise.catch(() => cache.delete(url));
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(url, promise);
    return promise;
}
