import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { EVENT_PAGES } from "../../config/eventPages";
import { EventArticle } from "../../services/eventRssService";
import EventSubNav from "../../components/events/EventSubNav";
import { EventError, EventLoading, FailedFeedsNotice } from "../../components/events/EventStatus";
import { EsportsHero, EsportsRow, EsportsTile } from "../../components/events/EsportsCards";
import { useEventNews, useProgressiveList } from "./hooks";
import { detailPath, normalizeText } from "./utils";
import "./ev.css";
import "./esports.css";

interface EsportsProps {
    search: string;
}

const page = EVENT_PAGES.esports;

// Trang Esports: bài lớn, 3 bài hàng ngang, danh sách "Mới nhất" tự tải thêm khi cuộn, rồi nút "Xem thêm"
const Esports: React.FC<EsportsProps> = ({ search }) => {
    const navigate = useNavigate();
    const { articles, failedFeeds, status, reload } = useEventNews(page.feeds);

    const filtered = useMemo(() => {
        const words = normalizeText(search).split(" ").filter(Boolean);
        if (words.length === 0) return articles;
        return articles.filter((a) => {
            const text = normalizeText(a.title + " " + a.description);
            return words.every((w) => text.includes(w));
        });
    }, [articles, search]);

    const hero = filtered[0];
    const tiles = filtered.slice(1, 4);
    const rest = filtered.slice(4);
    const { count, hasMore, autoMode, showButton, sentinelRef, loadMore } = useProgressiveList(rest.length, {
        initial: 5, step: 4, autoSteps: 3, buttonStep: 10,
    });
    const open = (article: EventArticle) => navigate(detailPath(article.link), { state: article });

    let content: React.ReactNode;
    if (page.feeds.length === 0) {
        content = <p className="ev-state">Chưa cấu hình feed Esports (xem config/events.ts).</p>;
    } else if (status === "loading" && articles.length === 0) {
        content = <EventLoading />;
    } else if (status === "error") {
        content = <EventError failedFeeds={failedFeeds} onRetry={reload} />;
    } else if (!hero) {
        content = <p className="ev-state">{articles.length === 0 ? "Chưa có bài viết." : "Không có bài phù hợp với từ khoá."}</p>;
    } else {
        content = (
            <>
                <EsportsHero article={hero} onOpen={open} />
                {tiles.length > 0 && (
                    <div className="es-tiles">
                        {tiles.map((a) => <EsportsTile key={a.id} article={a} onOpen={open} />)}
                    </div>
                )}
                {rest.length > 0 && (
                    <>
                        <div className="es-section-head">
                            <span className="es-section-label">MỚI NHẤT</span>
                            <span className="es-section-accent" />
                        </div>
                        {rest.slice(0, count).map((a) => <EsportsRow key={a.id} article={a} onOpen={open} />)}
                        {autoMode && hasMore && <div ref={sentinelRef} className="es-loading-more">Đang tải thêm...</div>}
                        {showButton && <button type="button" className="es-more" onClick={loadMore}>Xem thêm</button>}
                    </>
                )}
            </>
        );
    }

    return (
        <div className="ev-wrap">
            <div className="ev-container es-container">
                <EventSubNav />
                <nav className="es-breadcrumb"><a href="/">Trang chủ</a> <span>›</span> Esports</nav>
                <h1 className="es-title">Esports</h1>
                {status === "ready" && <FailedFeedsNotice failedFeeds={failedFeeds} onRetry={reload} />}
                <div className="es-layout">
                    <main className="es-main">{content}</main>
                    <aside className="es-side">
                        <div className="es-sidebox">
                            <h3>Liên kết hữu ích 🔗</h3>
                            <a href="https://thethao247.vn" target="_blank" rel="noreferrer">› Ngôi sao</a>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default Esports;
