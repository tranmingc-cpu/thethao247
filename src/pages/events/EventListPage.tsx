import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { EVENT_INTRO, EVENT_WIDGETS, EventPageConfig, isWrongArticle } from "../../config/eventPages";
import { EventArticle } from "../../services/eventRssService";
import EventSubNav from "../../components/events/EventSubNav";
import { EventError, EventLoading, FailedFeedsNotice } from "../../components/events/EventStatus";
import { useEventNews } from "./hooks";
import { detailPath, formatDateTime, normalizeText } from "./utils";
import "./ev.css";
import "./events.css";

type SortMode = "latest" | "oldest";
const STEP = 10;

interface EventListPageProps {
    page: EventPageConfig;
    search: string;   // từ khoá từ ô tìm kiếm ở header
}

function dateLabel(pubDate: string | null): string {
    return formatDateTime(pubDate) || "Vừa cập nhật";
}

// Ảnh bài, không có thì hiện khung chữ
const Picture: React.FC<{ article: EventArticle; fallbackClass: string }> = ({ article, fallbackClass }) =>
    article.image !== "" ? (
        <img src={article.image} alt={article.title} loading="lazy" referrerPolicy="no-referrer" />
    ) : (
        <div className={fallbackClass}>THỂ THAO 247</div>
    );

// Trang danh mục của Sự kiện và Xe & Công nghệ.
// Bố cục theo trang Sự kiện chuẩn: hero 1 lớn + 2 nhỏ, khung giới thiệu, widget lịch/BXH của giải,
// danh sách "Tin mới nhất" và sidebar "Tin nổi bật".
const EventListPage: React.FC<EventListPageProps> = ({ page, search }) => {
    const navigate = useNavigate();
    const { articles, failedFeeds, status, reload } = useEventNews(page.feeds);
    const [selected, setSelected] = useState<string>("Tất cả");
    const [sortBy, setSortBy] = useState<SortMode>("latest");
    const [visible, setVisible] = useState<number>(STEP);

    useEffect(() => {
        setSelected("Tất cả");
    }, [page.key]);

    useEffect(() => {
        setVisible(STEP);
    }, [selected, search, sortBy]);

    // lọc theo chuyên mục và từ khoá; bài đã sắp xếp mới nhất từ service
    const matched = useMemo(() => {
        const words = normalizeText(search).split(" ").filter(Boolean);
        return articles.filter((a) => {
            if (isWrongArticle(a)) return false;
            if (selected !== "Tất cả" && !a.topics.includes(selected)) return false;
            if (words.length === 0) return true;
            const text = normalizeText(a.title + " " + a.description);
            return words.every((w) => text.includes(w));
        });
    }, [articles, selected, search]);

    // 3 bài đầu cố định, không đổi khi chọn mới nhất / cũ nhất
    const featured = matched.slice(0, 3);
    const featuredIds = new Set(featured.map((a) => a.id));
    const sidebar = matched.slice(3, 8);
    const rest = matched.filter((a) => !featuredIds.has(a.id));
    const ordered = sortBy === "latest" ? rest : [...rest].reverse();
    const listItems = ordered.slice(0, visible);

    const widgets = selected === "Tất cả" ? [] : EVENT_WIDGETS[selected] || [];
    const intro = selected === "Tất cả" ? "" : EVENT_INTRO[selected] || "";
    const open = (article: EventArticle) => navigate(detailPath(article.link), { state: article });

    let body: React.ReactNode;
    if (page.feeds.length === 0) {
        body = <div className="events-empty">Chưa cấu hình tin cho mục này.</div>;
    } else if (status === "loading" && articles.length === 0) {
        body = <EventLoading />;
    } else if (status === "error") {
        body = <EventError failedFeeds={failedFeeds} onRetry={reload} />;
    } else if (featured.length === 0) {
        body = <div className="events-empty">Không có bài viết nào phù hợp với bộ lọc hiện tại.</div>;
    } else {
        const hero = featured[0];
        body = (
            <>
                <div className="events-hero-grid">
                    <article className="events-hero-main" onClick={() => open(hero)}>
                        <Picture article={hero} fallbackClass="events-no-image" />
                        <div className="events-hero-overlay">
                            <span className="events-tag">{hero.topics[0] || "Tin tức"}</span>
                            <h2>{hero.title}</h2>
                            <time>{dateLabel(hero.pubDate)}</time>
                        </div>
                    </article>
                    <div className="events-hero-side">
                        {featured.slice(1, 3).map((a) => (
                            <article className="events-hero-small" key={a.id} onClick={() => open(a)}>
                                <Picture article={a} fallbackClass="events-no-image" />
                                <div className="events-small-overlay">
                                    <h3>{a.title}</h3>
                                    <time>{dateLabel(a.pubDate)}</time>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>

                {intro !== "" && (
                    <section className="events-info-panel">
                        <h2>{selected}</h2>
                        <p>{intro}</p>
                    </section>
                )}

                {widgets.length > 0 && (
                    <section className="events-widgets-section">
                        {widgets.map((w) => (
                            <div className="events-widget-card" key={w.title}>
                                <div className="events-widget-heading">
                                    <div>
                                        <h2>{w.title}</h2>
                                        <p>{w.description}</p>
                                    </div>
                                </div>
                                <iframe
                                    className={"events-widget-iframe" + (w.compact ? " events-widget-iframe-compact" : "")}
                                    title={w.title}
                                    src={w.url}
                                    loading="lazy"
                                />
                            </div>
                        ))}
                    </section>
                )}

                <div className="events-content-grid">
                    <div className="events-news-list">
                        <div className="events-subheading">
                            <h2>Tin mới nhất</h2>
                            <span>{rest.length} bài</span>
                        </div>
                        {listItems.map((a) => (
                            <article className="events-list-item" key={a.id} onClick={() => open(a)}>
                                <div className="events-list-image">
                                    <Picture article={a} fallbackClass="events-no-image" />
                                </div>
                                <div className="events-list-content">
                                    <span className="events-tag">{a.topics[0] || "Tin tức"}</span>
                                    <h3>{a.title}</h3>
                                    <p>{a.description}</p>
                                    <time>{dateLabel(a.pubDate)}</time>
                                </div>
                            </article>
                        ))}
                        {rest.length > visible && (
                            <button type="button" className="events-load-more" onClick={() => setVisible((v) => v + STEP)}>
                                Xem thêm tin tức
                            </button>
                        )}
                    </div>

                    <aside className="events-sidebar">
                        <section className="events-sidebar-card">
                            <h2>Tin nổi bật</h2>
                            <ol className="events-trending-list">
                                {sidebar.map((a, index) => (
                                    <li key={a.id} onClick={() => open(a)}>
                                        <b>{String(index + 1).padStart(2, "0")}</b>
                                        <span>{a.title}</span>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    </aside>
                </div>
            </>
        );
    }

    return (
        <main className="events-page">
            <EventSubNav />

            <section className="events-filter-panel">
                <div className="events-filter-row">
                    <strong>{page.title.toUpperCase()}:</strong>
                    <div className="events-pills">
                        <button type="button" className={selected === "Tất cả" ? "active" : ""} onClick={() => setSelected("Tất cả")}>
                            Tất cả
                        </button>
                        {page.feeds.map((feed) => (
                            <button
                                type="button"
                                key={feed.slug}
                                className={selected === feed.name ? "active" : ""}
                                onClick={() => setSelected(feed.name)}
                            >
                                {feed.name}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="events-sort-row">
                    <span>Sắp xếp:</span>
                    <button type="button" className={sortBy === "latest" ? "active" : ""} onClick={() => setSortBy("latest")}>
                        Mới nhất
                    </button>
                    <button type="button" className={sortBy === "oldest" ? "active" : ""} onClick={() => setSortBy("oldest")}>
                        Cũ nhất
                    </button>
                </div>
            </section>

            {search.trim() !== "" && (
                <div className="events-search-status">
                    Kết quả tìm kiếm cho <strong>“{search}”</strong>: {matched.length} bài viết
                </div>
            )}
            {status === "ready" && <FailedFeedsNotice failedFeeds={failedFeeds} onRetry={reload} />}

            <div className="events-columns">
                <section className="events-main-column">
                    <div className="events-section-heading">
                        <h1>{selected === "Tất cả" ? page.title : selected}</h1>
                        <span>{matched.length} bài viết</span>
                    </div>
                    {body}
                </section>
            </div>
        </main>
    );
};

export default EventListPage;
