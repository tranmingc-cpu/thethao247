import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { EVENT_PAGE_LIST } from "../../config/eventPages";
import { fetchArticleHtml } from "../../services/articleService";
import { ArticleBody, parseArticleHtml } from "../../services/articleExtract";
import { EventArticle, loadEventFeeds } from "../../services/eventRssService";
import { getCurrentUser } from "../../services/authService";
import AuthModal from "../../components/authModal";
import { User } from "../../types/types";
import { isFavorite, toggleFavorite } from "../../services/favoriteService";
import { NewsItem, RssCategory } from "../../types/types";
import { authorInitial, avatarColor, detailPath, formatDateTime } from "./utils";
import "./detail.css";

type ArticleState = Partial<EventArticle>;

const ALL_FEEDS: RssCategory[] = EVENT_PAGE_LIST
    .flatMap((page) => page.feeds)
    .filter((feed, index, list) => list.findIndex((f) => f.slug === feed.slug) === index);

function pageForTopic(topic: string): string {
    if (topic === "Esports") return "/su-kien/esports";
    if (topic === "Xe" || topic === "Công nghệ") return "/su-kien/xe-cong-nghe";
    return "/su-kien";
}

type Status = "loading" | "ready" | "error";

const EventDetailPage: React.FC = () => {
    const [params] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();
    const url = params.get("url") || "";
    const state = (location.state as ArticleState | null) ?? null;
    const [currentUser, setCurrentUser] = useState<User | null>(() => getCurrentUser());
    const [authOpen, setAuthOpen] = useState<boolean>(false);
    const [commentText, setCommentText] = useState<string>("");
    const [comments, setComments] = useState<Array<{ id: string; user: string; text: string; createdAt: string }>>(() => {
        try {
            return JSON.parse(localStorage.getItem("event-comments-" + url) || "[]");
        } catch {
            return [];
        }
    });

    const [body, setBody] = useState<ArticleBody | null>(null);
    const [status, setStatus] = useState<Status>("loading");
    const [pool, setPool] = useState<EventArticle[]>([]);
    const [copied, setCopied] = useState<boolean>(false);
    const [saved, setSaved] = useState<boolean>(false);
    const [bodyFontSize, setBodyFontSize] = useState<number>(17);

    useEffect(() => {
        try {
            setComments(JSON.parse(localStorage.getItem("event-comments-" + url) || "[]"));
        } catch {
            setComments([]);
        }
        setCommentText("");
    }, [url]);

    useEffect(() => {
        window.scrollTo(0, 0);
        if (url === "") {
            setStatus("error");
            return;
        }
        let alive = true;
        setStatus("loading");
        setBody(null);
        fetchArticleHtml(url)
            .then((html) => {
                if (!alive) return;
                const parsed = parseArticleHtml(html, url);
                setBody(parsed);
                setStatus(parsed.textLength >= 300 ? "ready" : "error");
            })
            .catch(() => {
                if (alive) setStatus("error");
            });
        return () => {
            alive = false;
        };
    }, [url]);

    useEffect(() => {
        if (status === "loading") return;
        let alive = true;
        loadEventFeeds(ALL_FEEDS)
            .then(({ articles }) => {
                if (alive) setPool(articles);
            })
            .catch(() => {
                if (alive) setPool([]);
            });
        return () => {
            alive = false;
        };
    }, [url, status]);

    useEffect(() => {
        setSaved(url !== "" && isFavorite(url, currentUser?.id));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url]);

    const normalizedCurrentUrl = (value: string) => {
        try {
            const parsed = new URL(value);
            return parsed.origin + parsed.pathname.replace(/\/$/, "");
        } catch {
            return value.replace(/\/$/, "");
        }
    };
    const currentArticle = state ?? pool.find((article) =>
        normalizedCurrentUrl(article.link) === normalizedCurrentUrl(url)
    );
    const currentId = currentArticle?.id ?? "";
    const topics = currentArticle?.topics ?? [];

    const others = useMemo(
        () => pool.filter((a) => a.link !== url && a.id !== currentId),
        [pool, url, currentId]
    );
    const related = useMemo(() => {
        const sameTopic = others.filter((a) => a.topics.some((t) => topics.includes(t)));
        const preferred = sameTopic.length >= 6 ? sameTopic : others;
        const preferredIds = new Set(preferred.map((a) => a.link));
        const remaining = others.filter((a) => !preferredIds.has(a.link));
        return [...preferred, ...remaining].slice(0, 13);
    }, [others, topics]);
    const teaser = related[0];
    const cards = related.slice(1, 7);
    const otherRelated = related.slice(7, 13);
    const trending = others.slice(0, 5);
    const latest = others.slice(0, 4);

    if (url === "") {
        return (
            <div className="dt-wrap">
                <div className="dt-container">
                    <p className="dt-state">Thiếu địa chỉ bài viết.</p>
                    <Link to="/su-kien">← Về trang Sự kiện</Link>
                </div>
            </div>
        );
    }

    const title = body?.title || state?.title || (status === "loading" ? "Đang tải..." : "Bài viết");
    const author = body?.author || state?.author || "";
    const lead = body?.lead || state?.description || "";
    const pubDate = body?.publishedAt || state?.pubDate || null;
    const cover = body?.heroImage || state?.image || "";
    const showCover = cover !== "" && !(body !== null && body.html.includes(cover));
    const topic = topics[0] || "Sự kiện";

    const fbLink = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);

    const toggleSave = () => {
        if (!currentUser) {
            alert("Vui lòng đăng nhập để lưu bài viết yêu thích!");
            return;
        }
        const item: NewsItem = {
            id: url,
            title,
            image: cover,
            description: lead,
            link: url,
            category: topic,
            pubDate,
        };
        setSaved(toggleFavorite(item, currentUser.id));
    };

    const copyLink = async () => {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(url);
            } else {
                const field = document.createElement("textarea");
                field.value = url;
                field.style.position = "fixed";
                field.style.opacity = "0";
                document.body.appendChild(field);
                field.select();
                const copiedSuccessfully = document.execCommand("copy");
                field.remove();
                if (!copiedSuccessfully) throw new Error("Không thể sao chép");
            }
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2200);
        } catch {
            setCopied(false);
        }
    };

    const goBackToListing = () => {
        navigate(pageForTopic(topic), { replace: true });
    };

    const printArticle = () => window.print();

    const handleCommentSubmit = () => {
        if (!currentUser) {
            setAuthOpen(true);
            return;
        }
        const text = commentText.trim();
        if (text === "") return;
        const next = [
            ...comments,
            {
                id: `comment_${Date.now()}`,
                user: currentUser.fullName || currentUser.username,
                text,
                createdAt: new Date().toISOString(),
            },
        ];
        setComments(next);
        localStorage.setItem("event-comments-" + url, JSON.stringify(next));
        setCommentText("");
    };

    const handleArticleBodyClick = (event: React.MouseEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement;
        const anchor = target.closest("a");
        if (!(anchor instanceof HTMLAnchorElement)) return;

        const href = anchor.href;
        if (!href) return;

        try {
            const targetUrl = new URL(href, window.location.href);
            const isTheThao247 = /(^|\.)thethao247\.vn$/i.test(targetUrl.hostname);
            const isArticle = /\.html$/i.test(targetUrl.pathname);
            if (!isTheThao247 || !isArticle) return;

            event.preventDefault();
            const article = pool.find((item) => item.link === targetUrl.href || item.link === targetUrl.href.replace(/\/$/, ""));
            navigate(detailPath(targetUrl.href), article ? { state: article } : undefined);
        } catch {

        }
    };

    return (
        <div className="dt-wrap">
            <nav className="dt-floating-rail" aria-label="Chia sẻ và điều hướng">
                <a className="dt-floating-button dt-facebook" href={fbLink} target="_blank" rel="noreferrer" aria-label="Chia sẻ Facebook" title="Facebook">f</a>
                <button className="dt-floating-button" type="button" onClick={printArticle} aria-label="In bài viết" title="In bài viết">⎙</button>
                <button className="dt-floating-button dt-back-button" type="button" onClick={goBackToListing} aria-label="Quay lại chuyên mục" title="Quay lại chuyên mục">←</button>
            </nav>
            {copied && <div className="dt-toast" role="status">Đã sao chép link bài viết</div>}
            <div className="dt-container">
                <nav className="dt-breadcrumb">
                    <Link to="/">Trang chủ</Link> <span>›</span> <Link to={pageForTopic(topic)}>{topic}</Link>{" "}
                    <span>›</span> Tin tức
                </nav>

                <div className="dt-layout">
                    <div className="dt-col-main">
                        <article className="dt-main">
                            <div className="dt-top">
                                <span className="dt-category-tag">{topic}</span>
                                <button type="button" className={saved ? "dt-save saved" : "dt-save"} onClick={toggleSave}>
                                    {saved ? "Đã lưu trang này" : "Lưu vào yêu thích"}
                                </button>
                            </div>

                            <h1 className="dt-title">{title}</h1>
                            <div className="dt-meta">
                                <div className="dt-meta-info">
                                    {author !== "" && (
                                        <span className="dt-author">
                                            <span className="dt-avatar" style={{ background: avatarColor(author) }}>
                                                {authorInitial(author)}
                                            </span>
                                            {author}
                                        </span>
                                    )}
                                    {pubDate && <time>{formatDateTime(pubDate)}</time>}
                                </div>
                                <div className="dt-font-tools" aria-label="Điều chỉnh cỡ chữ bài viết">
                                    <span>Cỡ chữ</span>
                                    <button type="button" onClick={() => setBodyFontSize((size) => Math.max(14, size - 1))} aria-label="Giảm cỡ chữ">A−</button>
                                    <button type="button" onClick={() => setBodyFontSize(17)} aria-label="Cỡ chữ mặc định">A</button>
                                    <button type="button" onClick={() => setBodyFontSize((size) => Math.min(22, size + 1))} aria-label="Tăng cỡ chữ">A+</button>
                                </div>
                                <div className="dt-meta-actions">
                                    <a className="dt-round-action dt-facebook" href={fbLink} target="_blank" rel="noreferrer" aria-label="Chia sẻ Facebook" title="Facebook">f</a>
                                    <button className="dt-round-action" type="button" onClick={printArticle} aria-label="In bài viết" title="In bài viết">⎙</button>
                                </div>
                            </div>

                            {lead !== "" && <p className="dt-lead">{lead}</p>}
                            {showCover && (
                                <figure className="dt-figure">
                                    <img src={cover} alt={title} referrerPolicy="no-referrer" />
                                </figure>
                            )}

                            {status === "loading" && <p className="dt-state">Đang tải nội dung bài...</p>}
                            {status === "ready" && body !== null && (
                                <div className="dt-body" onClick={handleArticleBodyClick} style={{ fontSize: `${bodyFontSize}px` }} dangerouslySetInnerHTML={{ __html: body.html }} />
                            )}
                            {status === "error" && (
                                <div className="dt-notice">
                                    Chưa lấy được toàn bộ nội dung bài. Trang vẫn hiển thị tiêu đề và phần giới thiệu từ RSS,
                                    không thay bằng nội dung tự tạo.{" "}
                                    <a href={url} target="_blank" rel="noreferrer">Đọc bài gốc trên thethao247 ↗</a>
                                </div>
                            )}

                            <div className="dt-share">
                                <span>Chia sẻ:</span>
                                <a href={fbLink} target="_blank" rel="noreferrer">Facebook</a>
                                <button type="button" onClick={printArticle}>In bài viết</button>
                                <button type="button" onClick={copyLink}>Sao chép link</button>
                            </div>
                        </article>

                        {teaser && (
                            <section className="dt-teaser">
                                <Link className="dt-teaser-thumb" to={detailPath(teaser.link)} state={teaser}>
                                    {teaser.image !== "" ? <img src={teaser.image} alt={teaser.title} /> : <span>247</span>}
                                </Link>
                                <div className="dt-teaser-info">
                                    <span className="dt-kicker">TIN LIÊN QUAN</span>
                                    <h3><Link to={detailPath(teaser.link)} state={teaser}>{teaser.title}</Link></h3>
                                    <p>{teaser.description || "Tin mới nhất cùng chuyên mục."}</p>
                                    <Link className="dt-teaser-more" to={detailPath(teaser.link)} state={teaser}>
                                        Xem thêm
                                    </Link>
                                </div>
                            </section>
                        )}

                        <section className="dt-comments">
                            <h3>Ý kiến bạn đọc</h3>
                            {!currentUser && <p className="dt-comment-login-note">Bạn cần đăng nhập để tham gia bình luận.</p>}
                            <textarea
                                aria-label="Nội dung bình luận"
                                placeholder={currentUser ? "Mời bạn để lại bình luận..." : "Nhấn vào đây để đăng nhập và bình luận..."}
                                rows={3}
                                value={commentText}
                                readOnly={!currentUser}
                                onClick={() => { if (!currentUser) setAuthOpen(true); }}
                                onChange={(event) => setCommentText(event.target.value)}
                            />
                            <div className="dt-comment-foot">
                                <span>{currentUser ? `Đang bình luận với tài khoản ${currentUser.username}` : "Chưa đăng nhập? Đăng nhập để gửi bình luận."}</span>
                                <button type="button" onClick={handleCommentSubmit}>Gửi bình luận</button>
                            </div>
                            {comments.length > 0 && (
                                <div className="dt-comment-list">
                                    {comments.map((comment) => (
                                        <article className="dt-comment-item" key={comment.id}>
                                            <strong>{comment.user}</strong>
                                            <time>{formatDateTime(comment.createdAt)}</time>
                                            <p>{comment.text}</p>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>

                        {cards.length > 0 && (
                            <section className="dt-cards-section">
                                <h2>Nội dung liên quan</h2>
                                <div className="dt-cards">
                                    {cards.map((a) => (
                                        <Link key={a.id} className="dt-card" to={detailPath(a.link)} state={a}>
                                            <div className="dt-card-img">
                                                {a.image !== "" ? <img src={a.image} alt={a.title} /> : <span>247</span>}
                                            </div>
                                            <h3>{a.title}</h3>
                                            <small>{formatDateTime(a.pubDate)}</small>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                        {otherRelated.length > 0 && (
                            <section className="dt-other-related">
                                <h2>Nội dung liên quan khác</h2>
                                <div className="dt-other-related-list">
                                    {otherRelated.map((a) => (
                                        <article className="dt-other-related-item" key={a.id}>
                                            <Link className="dt-other-related-thumb" to={detailPath(a.link)} state={a}>
                                                {a.image !== "" ? <img src={a.image} alt={a.title} /> : <span>247</span>}
                                            </Link>
                                            <div className="dt-other-related-info">
                                                <Link className="dt-other-related-title" to={detailPath(a.link)} state={a}>{a.title}</Link>
                                                {a.description && <p>{a.description}</p>}
                                                <small>{formatDateTime(a.pubDate)}</small>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    <aside className="dt-side">
                        <section className="dt-side-card">
                            <h3 className="dt-side-title">Tin nổi bật</h3>
                            <ol className="dt-trend">
                                {trending.map((a, index) => (
                                    <li key={a.id}>
                                        <b>{String(index + 1).padStart(2, "0")}</b>
                                        <div>
                                            <Link to={detailPath(a.link)} state={a}>{a.title}</Link>
                                            <span>
                                                {a.topics[0] || "Tin tức"} - {formatDateTime(a.pubDate)}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </section>

                        <section className="dt-side-card">
                            <h3 className="dt-side-title">Mới nhất</h3>
                            {latest.map((a) => (
                                <Link key={a.id} className="dt-latest-item" to={detailPath(a.link)} state={a}>
                                    <span className="dt-latest-thumb">
                                        {a.image !== "" ? <img src={a.image} alt={a.title} /> : <span>247</span>}
                                    </span>
                                    <span>
                                        <span className="dt-latest-title">{a.title}</span>
                                        <span className="dt-latest-meta">{formatDateTime(a.pubDate)}</span>
                                    </span>
                                </Link>
                            ))}
                        </section>
                    </aside>
                </div>
            </div>
            <AuthModal
                isOpen={authOpen}
                onClose={() => setAuthOpen(false)}
                onAuthSuccess={(user) => {
                    setCurrentUser(user);
                    setAuthOpen(false);
                }}
            />
        </div>
    );
};

export default EventDetailPage;
