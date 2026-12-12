import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { fetchArticleHtml } from '../../services/articleService';
import { getCurrentUser } from '../../services/authService';
import { isFavorite, toggleFavorite } from '../../services/favoriteService';
import { getComments, addComment, deleteComment, CommentItem } from '../../services/commentService';
import { parseArticleHtml, ArticleBody } from '../../services/articleExtract';
import ScrollToTop from './ScrollToTop';
import { NewsItem } from '../../types/types';
import '../detail.css';

function formatDate(date: string | null) {
    if (!date) return '';
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')} - ${d.toLocaleDateString('vi-VN')}`;
}

const SAVED_KEY = 'sport_current_article';

function readSavedArticle(): NewsItem | null {
    try {
        const raw = sessionStorage.getItem(SAVED_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

const SportArticlePage: React.FC = () => {
    const navigate = useNavigate();
    const reduxArticle = useSelector((s: RootState) => s.news.selectedArticle);
    const [savedArticle] = useState<NewsItem | null>(readSavedArticle);
    const article = reduxArticle ?? savedArticle;

    useEffect(() => {
        if (!reduxArticle) return;
        try {
            sessionStorage.setItem(SAVED_KEY, JSON.stringify(reduxArticle));
        } catch {
            /* bỏ qua nếu hết dung lượng */
        }
    }, [reduxArticle]);
    const [body, setBody] = useState<ArticleBody | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const currentUser = getCurrentUser();
    const articleKey = article ? (article.id || article.link) : '';
    const [saved, setSaved] = useState(false);
    const [comments, setComments] = useState<CommentItem[]>([]);
    const [commentText, setCommentText] = useState('');

    useEffect(() => {
        if (!article?.link) return;
        let cancelled = false;
        setLoading(true);
        setFailed(false);
        setBody(null);
        fetchArticleHtml(article.link)
            .then((html) => {
                if (cancelled) return;
                const parsed = parseArticleHtml(html, article.link);
                if (parsed.textLength < 200) setFailed(true);
                else setBody(parsed);
            })
            .catch(() => !cancelled && setFailed(true))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [article?.link]);

    useEffect(() => {
        if (!article) return;
        setSaved(isFavorite(article.id, currentUser?.id));
        setComments(getComments(articleKey));
        setCommentText('');
    }, [article, articleKey, currentUser?.id]);

    const handleToggleBookmark = () => {
        if (!article) return;
        if (!currentUser) {
            alert('Vui lòng đăng nhập để lưu bài viết yêu thích!');
            return;
        }
        setSaved(toggleFavorite(article, currentUser.id));
    };

    const handleSubmitComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) {
            alert('Vui lòng đăng nhập để bình luận bài viết này!');
            return;
        }
        if (!commentText.trim() || !articleKey) return;
        setComments(addComment(articleKey, currentUser, commentText));
        setCommentText('');
    };

    const handleDeleteComment = (commentId: string) => {
        if (!currentUser || !articleKey) return;
        setComments(deleteComment(articleKey, commentId, currentUser.id));
    };

    if (!article) {
        return (
            <div className="detail-wrapper">
                <p>Không tìm thấy bài viết.</p>
                <Link to="/the-thao">← Về trang các môn thể thao</Link>
            </div>
        );
    }

    const image = body?.heroImage || article.image;

    return (
        <div className="detail-wrapper">
            <div className="breadcrumb">
                <button type="button" onClick={() => navigate(-1)}>← Quay lại</button>
                <span>/</span>
                <span>{article.category}</span>
            </div>

            <article className="detail-main" style={{ maxWidth: 860, margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="detail-category-tag">{article.category}</span>
                    <button
                        type="button"
                        onClick={handleToggleBookmark}
                        style={{
                            background: saved ? '#0284c7' : '#f0f9ff',
                            color: saved ? '#ffffff' : '#0284c7',
                            border: '1px solid #bae6fd',
                            padding: '6px 14px',
                            borderRadius: 20,
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer'
                        }}
                    >
                        {saved ? 'Đã lưu trang này' : 'Lưu vào yêu thích'}
                    </button>
                </div>

                <h1 className="detail-title">{body?.title || article.title}</h1>
                <div className="detail-meta">
                    <span>⏱ {formatDate(body?.publishedAt || article.pubDate)}</span>
                    {body?.author && <><span>•</span><span>{body.author}</span></>}
                    <span>•</span>
                    <span>Nguồn: Thể Thao 247</span>
                </div>

                <div className="detail-sapo">{body?.lead || article.description}</div>

                {image && (
                    <div className="detail-cover">
                        <img src={image} alt={article.title} referrerPolicy="no-referrer" />
                    </div>
                )}

                <div className="detail-content">
                    {loading && <p>Đang tải nội dung bài viết...</p>}
                    {body && <div dangerouslySetInnerHTML={{ __html: body.html }} />}
                    {failed && <p>Không tải được toàn văn, bạn có thể đọc đầy đủ ở bài gốc bên dưới.</p>}
                </div>

                <div className="detail-original-link">
                    <span>Nguồn: Thể Thao 247</span>
                    <a href={article.link} target="_blank" rel="noreferrer">Xem bài gốc ↗</a>
                </div>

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
                        <div className="comment-login-prompt">Vui lòng đăng nhập để bình luận bài viết này.</div>
                    )}
                    <div className="comment-list">
                        {comments.length === 0 ? (
                            <p className="comment-empty">Chưa có bình luận nào. Hãy là người đầu tiên bình luận!</p>
                        ) : (
                            comments.map((c) => (
                                <div key={c.id} className="comment-item">
                                    <div className="comment-avatar">{c.userName.charAt(0).toUpperCase()}</div>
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
            </article>
            <ScrollToTop/>
        </div>
    );
};

export default SportArticlePage;