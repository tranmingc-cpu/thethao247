import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { setSearch } from "./store";
import { NewsItem } from "../types/types.ts";
import { getCurrentUser } from "../services/authService";
import { isFavorite, toggleFavorite } from "../services/favoriteService";
import { getComments, addComment, deleteComment, CommentItem } from "../services/commentService";
import { fetchArticleHtml } from "../services/articleService";
import { parseArticleHtml, ArticleBody } from "../services/articleExtract";
import "./detail.css";
interface DetailProps {
    article: NewsItem | null;
    onBack: () => void;
    onSelectArticle: (article: NewsItem) => void;
    allNews?: NewsItem[];
}
const Detail: React.FC<DetailProps> = ({ article, onBack, onSelectArticle, allNews = [] }) => {
    const [saved, setSaved] = useState<boolean>(false);
    const [comments, setComments] = useState<CommentItem[]>([]);
    const [commentText, setCommentText] = useState<string>("");
    const [articleBody, setArticleBody] = useState<ArticleBody | null>(null);
    const [loadingBody, setLoadingBody] = useState<boolean>(false);
    const currentUser = getCurrentUser();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const articleKey = article ? (article.id || article.link) : "";

    const articleTags = React.useMemo(() => {
        if (!article) return [];
        const text = `${article.title} ${article.description} ${article.category}`.toLowerCase();
        const tagRules: { keywords: string[]; label: string; query: string }[] = [
            { keywords: ["ngoại hạng anh", "premier league", "arsenal", "liverpool", "chelsea", "man city", "mu "], label: "#NgoạiHạngAnh", query: "Ngoại hạng Anh" },
            { keywords: ["v-league", "việt nam", "vff"], label: "#ViệtNam", query: "Việt Nam" },
            { keywords: ["cúp c1", "champions league"], label: "#CúpC1", query: "Cúp C1" },
            { keywords: ["la liga", "real madrid", "barcelona"], label: "#LaLiga", query: "La Liga" },
            { keywords: ["chuyển nhượng", "chiêu mộ", "hợp đồng"], label: "#ChuyểnNhượng", query: "Chuyển nhượng" },
            { keywords: ["tennis", "quần vợt", "atp", "wta"], label: "#Tennis", query: "Tennis" },
            { keywords: ["golf", "pga"], label: "#Golf", query: "Golf" },
            { keywords: ["bóng rổ", "nba", "vba"], label: "#BóngRổ", query: "Bóng rổ" },
            { keywords: ["cầu lông", "bwf"], label: "#CầuLông", query: "Cầu lông" },
            { keywords: ["bóng chuyền"], label: "#BóngChuyền", query: "Bóng chuyền" },
            { keywords: ["võ thuật", "mma", "boxing", "ufc"], label: "#VõThuật", query: "Võ thuật" },
            { keywords: ["pickleball"], label: "#Pickleball", query: "Pickleball" },
            { keywords: ["esports", "lmht", "liên quân", "pubg", "valorant"], label: "#Esports", query: "Esports" },
            { keywords: ["ô tô", "xe máy", "xe điện", "siêu xe"], label: "#Xe", query: "Xe" },
            { keywords: ["công nghệ", "ai", "smartphone"], label: "#CôngNghệ", query: "Công nghệ" },
            { keywords: ["sea games"], label: "#SEAGames", query: "SEA Games" },
            { keywords: ["world cup"], label: "#WorldCup", query: "World Cup" },
            { keywords: ["aff cup"], label: "#AFFCup", query: "AFF Cup" },
            { keywords: ["asian cup"], label: "#AsianCup", query: "Asian Cup" },
            { keywords: ["olympic"], label: "#Olympic", query: "Olympic" },
            { keywords: ["u23"], label: "#U23ChâuÁ", query: "U23" }
        ];
        const tags = tagRules
            .filter((rule) => rule.keywords.some((kw) => text.includes(kw)))
            .map(({ label, query }) => ({ label, query }));
        if (tags.length === 0 && article.category) {
            tags.push({ label: `#${article.category.replace(/\s+/g, "")}`, query: article.category });
        }
        return tags;
    }, [article]);

    useEffect(() => {
        if (!article) return;
        setSaved(isFavorite(article.id, currentUser?.id));
        setComments(getComments(articleKey));
        setCommentText("");
        setArticleBody(null);

        if (!article.link) return;
        let cancelled = false;
        setLoadingBody(true);
        fetchArticleHtml(article.link)
            .then((html) => {
                if (!cancelled) {
                    setArticleBody(parseArticleHtml(html, article.link));
                }
            })
            .catch(() => {
            })
            .finally(() => {
                if (!cancelled) setLoadingBody(false);
            });

        return () => {
            cancelled = true;
        };
    }, [article, articleKey, currentUser?.id]);

    const handleSubmitComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) {
            alert("Vui lòng đăng nhập để bình luận bài viết này!");
            return;
        }
        if (!commentText.trim() || !articleKey) return;
        setComments(addComment(articleKey, currentUser, commentText));
        setCommentText("");
    };

    const handleDeleteComment = (commentId: string) => {
        if (!currentUser || !articleKey) return;
        setComments(deleteComment(articleKey, commentId, currentUser.id));
    };

    const handleToggleBookmark = () => {
        if (!article) return;
        if (!currentUser) {
            alert("Vui lòng đăng nhập để lưu bài viết yêu thích!");
            return;
        }
        const result = toggleFavorite(article, currentUser.id);
        setSaved(result);
    };

    if (!article) {
        return (
            <div className="detail-wrapper">
                <button type="button" className="btn-back-home" onClick={onBack}>
                    ← Quay lại Trang Chủ
                </button>
                <p>Không tìm thấy nội dung bài viết.</p>
            </div>
        );
    }
    const relatedNews = allNews
        .filter(
            (item) =>
                item.id !== article.id &&
                item.link !== article.link &&
                (!article.category || item.category === article.category))
        .slice(0, 3);
    function formatDate(date: string | null) {
        if (!date) return "Vừa xong";
        try {
            const d = new Date(date);
            return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")} - ${d.toLocaleDateString("vi-VN")}`;
        } catch {
            return "Mới cập nhật";
        }
    }
    return (
        <div className="detail-wrapper">
            <div className="breadcrumb">
                <button type="button" onClick={onBack}>Trang chủ</button>
                <span>/</span>
                <span>{article.category || "Tin thể thao"}</span>
            </div>
            <div className="detail-layout">
                <article className="detail-main">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="detail-category-tag">{article.category || "Tin nóng"}</span>
                        <button
                            type="button"
                            onClick={handleToggleBookmark}
                            style={{
                                background: saved ? '#0284c7' : '#f0f9ff',
                                color: saved ? '#ffffff' : '#0284c7',
                                border: '1px solid #bae6fd',
                                padding: '6px 14px',
                                borderRadius: '20px',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            {saved ? 'Đã lưu trang này' : 'Lưu vào yêu thích'}
                        </button>
                    </div>
                    <h1 className="detail-title">{article.title}</h1>
                    <div className="detail-meta">
                        <span>⏱ {formatDate(article.pubDate)}</span>
                        <span>•</span>
                        <span>Nguồn: Thể Thao 247</span>
                        {articleBody?.author && (
                            <>
                                <span>•</span>
                                <span>Tác giả: {articleBody.author}</span>
                            </>
                        )}
                    </div>
                    {(articleBody?.lead || article.description) && (
                        <div className="detail-sapo">
                            {articleBody?.lead || article.description}
                        </div>
                    )}
                    {(articleBody?.heroImage || article.image) && (
                        <div className="detail-cover">
                            <img src={articleBody?.heroImage || article.image} alt={article.title} />
                        </div>
                    )}
                    {loadingBody ? (
                        <div className="detail-content">
                            <p style={{ color: "#64748b" }}>Đang tải nội dung đầy đủ từ TheThao247.vn...</p>
                        </div>
                    ) : articleBody?.html ? (
                        <div
                            className="detail-content"
                            dangerouslySetInnerHTML={{ __html: articleBody.html }}
                        />
                    ) : (
                        <div className="detail-content">
                            <p>{article.description}</p>
                        </div>
                    )}
                    {articleTags.length > 0 && (
                        <div className="detail-tags">
                            <span className="detail-tags-label">Thẻ:</span>
                            {articleTags.map((tag) => (
                                <button
                                    key={tag.label}
                                    type="button"
                                    className="detail-tag-btn"
                                    onClick={() => {
                                        dispatch(setSearch(tag.query));
                                        navigate("/");
                                        window.scrollTo({ top: 0, behavior: "smooth" });
                                    }}
                                >
                                    {tag.label}
                                </button>
                            ))}
                        </div>
                    )}
                    <section className="comments-section">
                        <h3 className="comments-title">Bình luận ({comments.length})</h3>
                        {currentUser ? (
                            <form className="comment-form" onSubmit={handleSubmitComment}>
                                <textarea
                                    rows={3}
                                    placeholder="Viết bình luận của bạn..."
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                />
                                <div className="comment-form-actions">
                                    <button type="submit" className="btn-submit-comment" disabled={!commentText.trim()}>
                                        Gửi bình luận
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="comment-login-prompt">
                                Vui lòng đăng nhập để bình luận bài viết này.
                            </div>
                        )}
                        <div className="comment-list">
                            {comments.length === 0 ? (
                                <p className="comment-empty">Chưa có bình luận nào. Hãy là người đầu tiên bình luận!</p>
                            ) : (
                                comments.map((c) => (
                                    <div key={c.id} className="comment-item">
                                        <div className="comment-avatar">
                                            {c.userName.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="comment-body">
                                            <div className="comment-header">
                                                <strong>{c.userName}</strong>
                                                <span>{formatDate(c.createdAt)}</span>
                                                {currentUser?.id === c.userId && (
                                                    <button
                                                        type="button"
                                                        className="comment-delete-btn"
                                                        onClick={() => handleDeleteComment(c.id)}
                                                    >
                                                        Xóa
                                                    </button>
                                                )}
                                            </div>
                                            <p className="comment-content">{c.content}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                    {relatedNews.length > 0 && (
                        <div className="related-section">
                            <h3 className="related-title">Tin cùng chuyên mục</h3>
                            <div className="related-grid">
                                {relatedNews.map((item, idx) => (
                                    <div
                                        key={item.id || idx}
                                        className="related-card"
                                        onClick={() => {
                                            onSelectArticle(item);
                                            window.scrollTo({ top: 0, behavior: "smooth" });
                                        }}>
                                        <div className="related-thumb">
                                            {item.image ? (
                                                <img src={item.image} alt={item.title} />) : (
                                                <div className="no-image">THỂ THAO 247</div>
                                            )}
                                        </div>
                                        <h5>{item.title}</h5>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </article>
                <aside className="sidebar-wrapper">
                    <div className="sidebar-card">
                        <h3 className="sidebar-title"> Tin Đọc Nhiều</h3>
                        <div className="trending-list">
                            {allNews.slice(0, 5).map((item, index) => (
                                <div
                                    className="trending-item"
                                    key={item.id || index}
                                    style={{ cursor: "pointer" }}
                                    onClick={() => {
                                        onSelectArticle(item);
                                        window.scrollTo({ top: 0, behavior: "smooth" });
                                    }}>
                                    <span className="trending-rank">0{index + 1}</span>
                                    <div className="trending-content">
                                        <h4>{item.title}</h4>
                                        <span>{item.category} • {formatDate(item.pubDate)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
};
export default Detail;

