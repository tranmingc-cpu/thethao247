import React, { useState } from "react";
import { EventArticle } from "../../services/eventRssService";
import { authorInitial, avatarColor, relativeTime } from "../../pages/events/utils";

interface CardProps {
    article: EventArticle;
    onOpen: (article: EventArticle) => void;
}

// Dòng tác giả: ảnh đại diện chữ cái đầu + tên (RSS không có tác giả thì hiện giờ đăng)
const AuthorLine: React.FC<{ article: EventArticle }> = ({ article }) => {
    if (article.author !== "") {
        return (
            <div className="es-author">
                <span className="es-avatar" style={{ background: avatarColor(article.author) }}>
                    {authorInitial(article.author)}
                </span>
                <span>{article.author}</span>
            </div>
        );
    }
    const time = relativeTime(article.pubDate);
    return time === "" ? null : <div className="es-time">{time}</div>;
};

const Thumb: React.FC<CardProps & { className: string }> = ({ article, onOpen, className }) => {
    const [failed, setFailed] = useState<boolean>(false);
    return (
        <a
            className={className}
            href={article.link}
            onClick={(e) => {
                e.preventDefault();
                onOpen(article);
            }}
        >
            {article.image !== "" && !failed ? (
                <img src={article.image} alt={article.title} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
            ) : (
                <span className="es-noimage">247</span>
            )}
        </a>
    );
};

const Title: React.FC<CardProps> = ({ article, onOpen }) => (
    <a
        href={article.link}
        onClick={(e) => {
            e.preventDefault();
            onOpen(article);
        }}
    >
        {article.title}
    </a>
);

// Bài lớn đầu trang: ảnh trái, chữ phải
export const EsportsHero: React.FC<CardProps> = ({ article, onOpen }) => (
    <article className="es-hero">
        <Thumb article={article} onOpen={onOpen} className="es-hero-img" />
        <div className="es-hero-body">
            <h2 className="es-hero-title"><Title article={article} onOpen={onOpen} /></h2>
            <AuthorLine article={article} />
            <p className="es-hero-summary">{article.description}</p>
        </div>
    </article>
);

// 3 bài hàng ngang: ảnh trên, tiêu đề dưới
export const EsportsTile: React.FC<CardProps> = ({ article, onOpen }) => (
    <article className="es-tile">
        <Thumb article={article} onOpen={onOpen} className="es-tile-img" />
        <h3 className="es-tile-title"><Title article={article} onOpen={onOpen} /></h3>
        <AuthorLine article={article} />
    </article>
);

// Danh sách "Mới nhất"
export const EsportsRow: React.FC<CardProps> = ({ article, onOpen }) => (
    <article className="es-row">
        <Thumb article={article} onOpen={onOpen} className="es-row-img" />
        <div className="es-row-body">
            <h3 className="es-row-title"><Title article={article} onOpen={onOpen} /></h3>
            <AuthorLine article={article} />
            <p className="es-row-summary">{article.description}</p>
        </div>
    </article>
);
