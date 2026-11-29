import { useCallback, useEffect, useRef, useState } from "react";
import { RssCategory } from "../../types/types";
import { EventArticle, loadEventFeeds } from "../../services/eventRssService";

type Status = "loading" | "ready" | "error";

// Tải các feed của 1 trang. Có ít nhất 1 feed tải được là hiện bài; feed lỗi được báo riêng.
export function useEventNews(feeds: RssCategory[]) {
    const [articles, setArticles] = useState<EventArticle[]>([]);
    const [failedFeeds, setFailedFeeds] = useState<string[]>([]);
    const [status, setStatus] = useState<Status>("loading");
    const alive = useRef<boolean>(true);
    const feedKey = feeds.map((f) => f.slug).join(",");

    const load = useCallback((force: boolean) => {
        setStatus("loading");
        loadEventFeeds(feeds, force).then((result) => {
            if (!alive.current) return;   // đã rời trang thì không cập nhật nữa
            setArticles(result.articles);
            setFailedFeeds(result.failedFeeds);
            setStatus(result.articles.length === 0 && result.failedFeeds.length === feeds.length ? "error" : "ready");
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [feedKey]);

    useEffect(() => {
        alive.current = true;
        load(false);
        return () => {
            alive.current = false;
        };
    }, [load]);

    return { articles, failedFeeds, status, reload: () => load(true) };
}

interface ListOptions {
    initial: number;       // số bài ban đầu
    step: number;          // mỗi lần tự tải thêm khi cuộn
    autoSteps: number;     // số lần tự tải khi cuộn (0 = chỉ dùng nút "Xem thêm")
    buttonStep: number;    // mỗi lần bấm "Xem thêm"
}

// Hiển thị dần danh sách: tự tải thêm khi cuộn xuống cuối (vài lần), sau đó dùng nút "Xem thêm"
export function useProgressiveList(total: number, options: ListOptions) {
    const { initial, step, autoSteps, buttonStep } = options;
    const [count, setCount] = useState<number>(initial);
    const [autoLoads, setAutoLoads] = useState<number>(0);
    const sentinelRef = useRef<HTMLDivElement | null>(null);

    const hasObserver = typeof IntersectionObserver !== "undefined";
    const hasMore = count < total;
    const autoMode = hasObserver && autoLoads < autoSteps;

    // đổi bộ lọc / dữ liệu thì quay về đầu danh sách
    useEffect(() => {
        setCount(initial);
        setAutoLoads(0);
    }, [total, initial]);

    useEffect(() => {
        const el = sentinelRef.current;
        if (!hasMore || !autoMode || !el) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setCount((c) => c + step);
                    setAutoLoads((a) => a + 1);
                }
            },
            { rootMargin: "150px" }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [hasMore, autoMode, count, step]);

    return {
        count,
        hasMore,
        autoMode: hasMore && autoMode,
        showButton: hasMore && !autoMode,
        sentinelRef,
        loadMore: () => setCount((c) => c + buttonStep),
    };
}
