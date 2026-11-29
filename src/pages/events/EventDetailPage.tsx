import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { EVENT_PAGE_LIST } from "../../config/eventPages";
import { fetchArticleHtml } from "../../services/articleService";
import { ArticleBody, parseArticleHtml } from "../../services/articleExtract";
import { EventArticle, loadEventFeeds } from "../../services/eventRssService";
import { RssCategory } from "../../types/types";
import { authorInitial, avatarColor, detailPath, formatDateTime } from "./utils";
import "./detail.css";

// Thông tin bài được truyền từ trang danh sách (nếu mở trực tiếp thì không có)
type ArticleState = Partial<EventArticle>;

// Tất cả feed của các trang Người 3, dùng cho tin liên quan và tin nổi bật
const ALL_FEEDS: RssCategory[] = EVENT_PAGE_LIST
    .flatMap((page) => page.feeds)
    .filter((feed, index, list) => list.findIndex((f) => f.slug === feed.slug) === index);

type Status = "loading" | "ready" | "error";

const EventDetailPage: React.FC = () => {
    const [params] = useSearchParams();
    const location = useLocation();
    const url = params.get("url") || "";
    const state = (location.state as ArticleState | null) ?? null;

    const [body, setBody] = useState<ArticleBody | null>(null);
    const [status, setStatus] = useState<Status>("loading");
    const [pool, setPool] = useState<EventArticle[]>([]);
    const [copied, setCopied] = useState<boolean>(false);

    // mở bài khác thì cuộn lên đầu và tải lại nội dung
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

    // kho tin cho tin liên quan / tin nổi bật: chỉ tải sau khi bài chính đã xong, để không tranh băng thông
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

    const currentId = state?.id ?? "";
    const topics = state?.topics ?? [];

    // tin liên quan: cùng chủ đề trước, thiếu thì lấy tin mới nhất
    const others = useMemo(
        () => pool.filter((a) => a.link !== url && a.id !== currentId),
        [pool, url, currentId]
    );
    const related = useMemo(() => {
        const sameTopic = others.filter((a) => a.topics.some((t) => topics.includes(t)));
        return (sameTopic.length >= 6 ? sameTopic : others).slice(0, 7);
    }, [others, topics]);
    const teaser = related[0];
    const cards = related.slice(1, 7);
    const trending = others.slice(0, 5);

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

    const fbLink = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);
    const xLink = "https://twitter.com/intent/tweet?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(title);

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // trình duyệt không cho ghi clipboard thì thôi
        }
    };

    return (
        <div className="dt-wrap">
            <div className="dt-container">
                <nav className="dt-breadcrumb">
                    <Link to="/">Trang chủ</Link> <span>›</span> <Link to="/su-kien">Sự kiện</Link>
                    {topics[0] && (<><span>›</span> {topics[0]}</>)}
                </nav>

                <div className="dt-layout">
                    <div className="dt-col-main">
                        <article className="dt-main">
                            <h1 className="dt-title">{title}</h1>
                            <div className="dt-meta">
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

                            {lead !== "" && <p className="dt-lead">{lead}</p>}
                            {showCover && (
                                <figure className="dt-figure">
                                    <img src={cover} alt={title} referrerPolicy="no-referrer" />
                                </figure>
                            )}

                            {status === "loading" && <p className="dt-state">Đang tải nội dung bài...</p>}
                            {status === "ready" && body !== null && (
                                <div className="dt-body" dangerouslySetInnerHTML={{ __html: body.html }} />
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
                                <a href={xLink} target="_blank" rel="noreferrer">X</a>
                                <button type="button" onClick={copyLink}>
                                    {copied ? "Đã chép link" : "Sao chép link"}
                                </button>
                            </div>

                            {topics.length > 0 && (
                                <div className="dt-tags">
                                    {topics.map((topic) => (
                                        <span key={topic} className="dt-tag">{topic}</span>
                                    ))}
                                </div>
                            )}
                        </article>

                        {teaser && (
                            <section className="dt-teaser">
                                <Link className="dt-teaser-thumb" to={detailPath(teaser.link)} state={teaser}>
                                    {teaser.image !== "" ? <img src={teaser.image} alt={teaser.title} /> : <span>247</span>}
                                </Link>
                                <div className="dt-teaser-info">
                                    <span className="dt-kicker">TIN LIÊN QUAN</span>
                                    <h3>
                                        <Link to={detailPath(teaser.link)} state={teaser}>{teaser.title}</Link>
                                    </h3>
                                    <p>{teaser.description || "Tin mới nhất cùng chuyên mục."}</p>
                                </div>
                            </section>
                        )}

                        <section className="dt-comments">
                            <h3>Ý kiến bạn đọc</h3>
                            <textarea aria-label="Nội dung bình luận" placeholder="Mời bạn để lại bình luận..." rows={3} disabled />
                            <div className="dt-comment-foot">
                                <span>Vui lòng đăng nhập để tham gia bình luận.</span>
                                <button type="button" disabled>Gửi bình luận</button>
                            </div>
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
                    </div>

                    <aside className="dt-side">
                        <h3>Tin nổi bật</h3>
                        {trending.length === 0 && <p className="dt-state-small">Đang tải tin...</p>}
                        <ul>
                            {trending.map((a) => (
                                <li key={a.id}>
                                    <Link to={detailPath(a.link)} state={a}>{a.title}</Link>
                                    <span>{formatDateTime(a.pubDate)}</span>
                                </li>
                            ))}
                        </ul>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default EventDetailPage;
