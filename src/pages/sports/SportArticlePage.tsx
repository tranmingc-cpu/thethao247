import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { fetchArticleHtml } from '../../services/articleService';
import { parseArticleHtml, ArticleBody } from '../../services/articleExtract';
import '../detail.css';

function formatDate(date: string | null) {
    if (!date) return '';
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')} - ${d.toLocaleDateString('vi-VN')}`;
}

const SportArticlePage: React.FC = () => {
    const navigate = useNavigate();
    const article = useSelector((s: RootState) => s.news.selectedArticle);
    const [body, setBody] = useState<ArticleBody | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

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
                <span className="detail-category-tag">{article.category}</span>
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
            </article>
        </div>
    );
};

export default SportArticlePage;