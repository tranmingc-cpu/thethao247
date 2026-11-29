// Bóc nội dung đầy đủ của bài viết từ HTML trang gốc, chỉ giữ các thẻ an toàn.

export interface ArticleBody {
    title: string;
    author: string;
    lead: string;
    html: string;
    textLength: number;
    imageCount: number;
    publishedAt: string;   // ISO, "" nếu trang không có ngày
    heroImage: string;     // ảnh bìa (og:image), "" nếu không có
}

const DROP_SELECTOR = [
    "script", "style", "noscript", "iframe", "form", "nav", "aside", "footer", "header", "button",
    "svg", "input", "select", "textarea", "link", "meta", "video", "audio", "object", "embed", "template",
].join(",");

const ALLOWED_TAGS = new Set([
    "p", "br", "strong", "b", "em", "i", "u", "a", "h2", "h3", "h4", "ul", "ol", "li", "blockquote",
    "figure", "figcaption", "img", "table", "thead", "tbody", "tr", "th", "td",
]);

const NOISE_RE = /related|lien-quan|tin-lien|comment|binh-luan|share|social|banner|advert|quang-cao|sidebar|breadcrumb|newsletter|popup|modal|author-box|tag-list|widget/i;
const POSITIVE_RE = /article|content|detail|post|body|entry|news/i;
const NEGATIVE_RE = /comment|sidebar|footer|related|share|banner|advert|menu|nav|widget|social/i;

const CONTENT_SELECTORS = [
    "[itemprop='articleBody']", ".detail-content", ".content-detail", ".article-content", ".article-body",
    ".detail__content", ".post-content", ".entry-content", "#article-body", "#content_detail", ".fck_detail", ".news-content",
];
const LEAD_SELECTOR = "p.sapo, .sapo, .lead, .summary, [class*='sapo']";
const SITE_NAMES = ["thể thao 247", "thethao247", "thethao247.vn"];

interface Stats {
    images: number;
}

function squash(text: string): string {
    return text.replace(/\s+/g, " ").trim();
}

function textLength(el: Element): number {
    return squash(el.textContent || "").length;
}

function labelOf(el: Element): string {
    return (el.getAttribute("class") || "") + " " + (el.getAttribute("id") || "");
}

function countLongParagraphs(el: Element): number {
    let count = 0;
    el.querySelectorAll("p").forEach((p) => {
        if (textLength(p) > 80) count++;
    });
    return count;
}

// Bỏ script, quảng cáo, bình luận, tin liên quan... (khối có nhiều đoạn dài thì giữ lại)
function removeNoise(doc: Document): void {
    doc.querySelectorAll(DROP_SELECTOR).forEach((el) => el.remove());
    doc.querySelectorAll("[class], [id]").forEach((el) => {
        if (NOISE_RE.test(labelOf(el)) && countLongParagraphs(el) <= 3) {
            el.remove();
        }
    });
}

function findContainer(doc: Document): Element | null {
    for (const selector of CONTENT_SELECTORS) {
        const el = doc.querySelector(selector);
        if (el && countLongParagraphs(el) >= 2) return el;
    }

    // không có vùng quen thuộc: cho điểm khối cha của các đoạn văn
    const scores = new Map<Element, number>();
    doc.querySelectorAll("p").forEach((p) => {
        const len = textLength(p);
        if (len < 40) return;
        const score = 1 + Math.min(3, Math.floor(len / 100));
        const parent = p.parentElement;
        if (parent) scores.set(parent, (scores.get(parent) || 0) + score);
        const grand = parent?.parentElement;
        if (grand) scores.set(grand, (scores.get(grand) || 0) + score / 2);
    });

    let best: Element | null = null;
    let bestScore = 0;
    for (const [el, base] of scores) {
        let score = base;
        const label = labelOf(el);
        if (POSITIVE_RE.test(label)) score *= 1.4;
        if (NEGATIVE_RE.test(label)) score *= 0.3;
        let linkText = 0;
        el.querySelectorAll("a").forEach((a) => {
            linkText += textLength(a);
        });
        score *= 1 - Math.min(1, linkText / Math.max(1, textLength(el)));
        if (score > bestScore) {
            bestScore = score;
            best = el;
        }
    }
    return best;
}

function resolveUrl(raw: string | null | undefined, base: string): string {
    if (!raw) return "";
    try {
        const url = new URL(raw.trim(), base);
        return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch {
        return "";
    }
}

// Ảnh tải lười: ảnh thật nằm trong data-src / data-original, src chỉ là ảnh giữ chỗ
function imageSource(el: Element, base: string): string {
    for (const attr of ["data-original", "data-src", "data-lazy-src", "src"]) {
        const value = resolveUrl(el.getAttribute(attr), base);
        if (value !== "") return value;
    }
    const srcset = el.getAttribute("data-srcset") || el.getAttribute("srcset") || "";
    return resolveUrl(srcset.split(",")[0]?.trim().split(/\s+/)[0], base);
}

// Sao chép 1 node sang bản mới chỉ với thẻ cho phép (thẻ lạ thì bỏ vỏ, giữ chữ)
function copyNode(node: Node, parent: Node, doc: Document, base: string, stats: Stats): void {
    if (node.nodeType === Node.TEXT_NODE) {
        parent.appendChild(doc.createTextNode(node.textContent || ""));
        return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    const copyChildren = (target: Node) => {
        el.childNodes.forEach((child) => copyNode(child, target, doc, base, stats));
    };

    if (!ALLOWED_TAGS.has(tag)) {
        copyChildren(parent);
        return;
    }

    if (tag === "img") {
        const src = imageSource(el, base);
        if (src === "") return;
        const img = doc.createElement("img");
        img.setAttribute("src", src);
        img.setAttribute("alt", el.getAttribute("alt") || "");
        img.setAttribute("loading", "lazy");
        img.setAttribute("referrerpolicy", "no-referrer");
        parent.appendChild(img);
        stats.images++;
        return;
    }

    const out = doc.createElement(tag);
    if (tag === "a") {
        const href = resolveUrl(el.getAttribute("href"), base);
        if (href === "") {
            copyChildren(parent);
            return;
        }
        out.setAttribute("href", href);
        out.setAttribute("target", "_blank");
        out.setAttribute("rel", "noopener noreferrer");
    }
    if (tag === "td" || tag === "th") {
        ["colspan", "rowspan"].forEach((name) => {
            const value = el.getAttribute(name);
            if (value && /^\d{1,2}$/.test(value)) out.setAttribute(name, value);
        });
    }
    copyChildren(out);
    parent.appendChild(out);
}

function toIso(raw: string): string {
    const time = Date.parse(raw);
    return Number.isNaN(time) ? "" : new Date(time).toISOString();
}

export function parseArticleHtml(htmlText: string, baseUrl: string): ArticleBody {
    const doc = new DOMParser().parseFromString(htmlText, "text/html");
    const metaContent = (selector: string): string =>
        (doc.querySelector(selector)?.getAttribute("content") || "").trim();

    // tiêu đề, tác giả, sapo lấy trước khi dọn trang (có thể nằm trong vùng bị dọn)
    const title = squash(doc.querySelector("h1")?.textContent || "") || metaContent("meta[property='og:title']");

    let author = metaContent("meta[name='author']");
    if (author === "") {
        author = squash(doc.querySelector("[itemprop='author'], a[rel='author'], .author-name, .author_name")?.textContent || "");
    }
    if (author.length > 60 || SITE_NAMES.includes(author.toLowerCase())) {
        author = "";
    }

    let lead = squash(doc.querySelector(LEAD_SELECTOR)?.textContent || "");
    if (lead.length < 30 || lead.length > 500) {
        lead = metaContent("meta[property='og:description']");
    }

    const publishedAt = toIso(
        metaContent("meta[property='article:published_time']") ||
        metaContent("meta[name='pubdate']") ||
        doc.querySelector("time[datetime]")?.getAttribute("datetime") ||
        ""
    );
    const heroImage = resolveUrl(metaContent("meta[property='og:image']"), baseUrl);

    removeNoise(doc);

    const box = doc.createElement("div");
    const stats: Stats = { images: 0 };
    const container = findContainer(doc);
    if (container) {
        const work = container.cloneNode(true) as Element;
        work.querySelectorAll("h1, time").forEach((el) => el.remove());

        // nếu đoạn đầu của bài chính là sapo thì bỏ để khỏi lặp
        const probe = squash(lead).slice(0, 40);
        if (probe !== "") {
            for (const p of Array.from(work.querySelectorAll("p")).slice(0, 3)) {
                if (squash(p.textContent || "").startsWith(probe)) {
                    p.remove();
                    break;
                }
            }
        }
        work.childNodes.forEach((child) => copyNode(child, box, doc, baseUrl, stats));
    }

    box.querySelectorAll("p, li, figcaption, h2, h3, h4, blockquote").forEach((el) => {
        const empty = (el.textContent || "").replace(/[\s\u00a0]+/g, "") === "";
        if (empty && el.querySelector("img") === null) el.remove();
    });

    const html = box.innerHTML;
    const probeEl = doc.createElement("div");
    probeEl.innerHTML = html;
    return {
        title,
        author,
        lead,
        html,
        textLength: textLength(probeEl),
        imageCount: stats.images,
        publishedAt,
        heroImage,
    };
}
