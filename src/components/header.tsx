import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logoImg from "../assets/logo.png";
import AuthModal from "./authModal";
import { getCurrentUser, logoutUser } from "../services/authService";
import { getFavorites, removeFavorite } from "../services/favoriteService";
import { User, NewsItem } from "../types/types";
import { ARTICLE_TAG_RULES } from "../config/tags";
import "./header.css";

interface HeaderProps {
    selectedCategory: string;
    onSelectCategory: (category: string) => void;
    search: string;
    onSearchChange: (value: string) => void;
    categories?: string[];
    onArticleClick?: (article: NewsItem) => void;
}
const Header: React.FC<HeaderProps> = ({
                                           selectedCategory,
                                           onSelectCategory,
                                           search,
                                           onSearchChange,
                                           categories = [],
                                           onArticleClick
                                       }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
    const [isTagsOpen, setIsTagsOpen] = useState<boolean>(false);
    const [favorites, setFavorites] = useState<NewsItem[]>([]);
    const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem("theme_mode") === "dark");
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
        try {
            localStorage.setItem("theme_mode", darkMode ? "dark" : "light");
        } catch {
        }
    }, [darkMode]);

    const loadFavorites = (userId?: string) => {
        setFavorites(getFavorites(userId));
    };

    useEffect(() => {
        const user = getCurrentUser();
        setCurrentUser(user);
        loadFavorites(user?.id);

        const handleFavChange = () => {
            const u = getCurrentUser();
            loadFavorites(u?.id);
        };

        window.addEventListener("favorites_changed", handleFavChange);
        return () => window.removeEventListener("favorites_changed", handleFavChange);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleLogout = () => {
        logoutUser();
        setCurrentUser(null);
        setIsDropdownOpen(false);
        loadFavorites(undefined);
    };

    const handleAuthSuccess = (user: User) => {
        setCurrentUser(user);
        loadFavorites(user.id);
    };

    const handleRemoveFavorite = (e: React.MouseEvent, articleId: string) => {
        e.stopPropagation();
        removeFavorite(articleId, currentUser?.id);
        loadFavorites(currentUser?.id);
    };

    const handleItemClick = (article: NewsItem) => {
        setIsDropdownOpen(false);
        if (onArticleClick) {
            onArticleClick(article);
        }
    };

    return (
        <header className="header-wrapper">
            <div className="top-bar">
                <div className="top-bar-container">
                    <div className="top-bar-left">
                        <span>{new Date().toLocaleDateString("vi-VN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
                        <span>•</span>
                        <span>Tin nhanh thể thao 24/7 liên tục cập nhật</span>
                    </div>
                    <div className="top-bar-right">
                        <Link to="/bong-da">Lịch thi đấu</Link>
                        <Link to="/bong-da">Kết quả</Link>
                        <Link to="/bong-da">Bảng xếp hạng</Link>
                    </div>
                </div>
            </div>
            <div className="header-main">
                <div className="brand-wrapper">
                    <Link to="/" className="logo-link">
                        <img src={logoImg} alt="Logo Thể Thao 247" className="header-logo-img" />
                    </Link>
                    <span className="header-tagline">Mạng tin tức & Cộng đồng Thể thao số 1</span>
                </div>
                <div className="header-actions-area">
                    <div className="header-search-col">
                        <form
                            className="header-search"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (location.pathname.startsWith("/chi-tiet")) {
                                    navigate("/");
                                }
                            }}
                        >
                        <div className="header-search">
                            <input
                                type="text"
                                placeholder="Tìm kiếm cầu thủ, giải đấu, tin chuyển nhượng..."
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                            />
                            {search && (
                                <button
                                    type="button"
                                    className="btn-clear-search"
                                    title="Xóa tìm kiếm"
                                    onClick={() => onSearchChange("")}
                                >
                                    ×
                                </button>
                            )}
                            <button type="submit" title="Tìm kiếm">Tìm kiếm</button>
                        </form>
                        <div className="tags-dropdown-wrapper">
                            <button
                                type="button"
                                className={`btn-tags-toggle ${isTagsOpen ? "open" : ""}`}
                                onClick={() => setIsTagsOpen((prev) => !prev)}
                            >
                                Tag # {isTagsOpen ? "▴" : "▾"}
                            </button>
                            {isTagsOpen && (
                                <div className="trending-tags-box">
                                    <div className="trending-tags">
                                        {ARTICLE_TAG_RULES.map((tag) => {
                                            const isActive = search.trim().toLowerCase() === tag.query.toLowerCase();
                                            return (
                                                <button
                                                    key={tag.label}
                                                    type="button"
                                                    className={`trending-tag-btn ${isActive ? "active" : ""}`}
                                                    onClick={() => {
                                                        onSearchChange(isActive ? "" : tag.query);
                                                        setIsTagsOpen(false);
                                                        if (location.pathname.startsWith("/chi-tiet")) {
                                                            navigate("/");
                                                        }
                                                    }}
                                                >
                                                    {tag.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                            <button type="button" title="Tìm kiếm">Tìm kiếm</button>
                        </div>
                        <div className="trending-tags">
                            {[
                                { label: "#NgoạiHạngAnh", query: "Ngoại hạng Anh" },
                                { label: "#VLeague", query: "V-League" },
                                { label: "#CúpC1", query: "Cúp C1" },
                                { label: "#ChuyểnNhượng", query: "Chuyển nhượng" },
                                { label: "#ViệtNam", query: "Việt Nam" }
                            ].map((tag) => {
                                const isActive = search.trim().toLowerCase() === tag.query.toLowerCase();
                                return (
                                    <button
                                        key={tag.label}
                                        type="button"
                                        className={`trending-tag-btn ${isActive ? "active" : ""}`}
                                        onClick={() => onSearchChange(isActive ? "" : tag.query)}
                                    >
                                        {tag.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <button
                        type="button"
                        className="btn-theme-toggle"
                        onClick={() => setDarkMode((prev) => !prev)}
                        title={darkMode ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"} >
                        {darkMode ? "☀️" : "🌙"}
                    </button>
                    <div className="header-user-box" ref={dropdownRef}>
                        {currentUser ? (
                            <div className="user-dropdown-wrapper">
                                <div
                                    className="user-profile-badge clickable"
                                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                >
                                    <span className="user-avatar-circle">{currentUser.username.charAt(0).toUpperCase()}</span>
                                    <span className="user-display-name">{currentUser.fullName || currentUser.username}</span>
                                    <span className="user-caret">{isDropdownOpen ? '▴' : '▾'}</span>
                                </div>

                                {isDropdownOpen && (
                                    <div className="user-dropdown-menu">
                                        <div className="dropdown-user-info">
                                            <strong>{currentUser.fullName || currentUser.username}</strong>
                                            <span className="dropdown-email">{currentUser.email}</span>
                                        </div>

                                        <div className="dropdown-divider" />

                                        <div className="dropdown-fav-header">
                                            <span>Trang báo yêu thích</span>
                                            <span className="fav-count-tag">{favorites.length}</span>
                                        </div>

                                        <div className="dropdown-fav-list">
                                            {favorites.length === 0 ? (
                                                <div className="fav-empty-note">
                                                    Chưa lưu bài viết nào.<br />
                                                    <small>Bấm "Lưu vào yêu thích" khi đọc bài để xem lại tại đây.</small>
                                                </div>
                                            ) : (
                                                favorites.map((item) => (
                                                    <div
                                                        key={item.id || item.link}
                                                        className="fav-item"
                                                        onClick={() => handleItemClick(item)}
                                                    >
                                                        {item.image && (
                                                            <img src={item.image} alt="" className="fav-item-thumb" />
                                                        )}
                                                        <div className="fav-item-content">
                                                            <p className="fav-item-title">{item.title}</p>
                                                            <span className="fav-item-cat">{item.category || 'Tin tức'}</span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            className="btn-remove-fav"
                                                            title="Bỏ lưu"
                                                            onClick={(e) => handleRemoveFavorite(e, item.id || item.link)}
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                ))
                                            )}
                                        </div>

                                        <div className="dropdown-divider" />

                                        <button
                                            type="button"
                                            className="dropdown-logout-btn"
                                            onClick={handleLogout}
                                        >
                                            Đăng xuất
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <button
                                type="button"
                                className="btn-login-header"
                                onClick={() => setIsAuthModalOpen(true)}
                            >
                                Đăng nhập
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <AuthModal
                isOpen={isAuthModalOpen}
                onClose={() => setIsAuthModalOpen(false)}
                onAuthSuccess={handleAuthSuccess}
            />
            <nav className="main-nav">
                <div className="nav-container">
                    <Link
                        to="/"
                        className={`nav-item ${location.pathname === "/" ? "active" : ""}`}
                        onClick={() => onSelectCategory("Tất cả")}
                    >
                        TRANG CHỦ
                    </Link>
                    <Link
                        to="/bong-da"
                        className={`nav-item ${location.pathname.startsWith("/bong-da") ? "active" : ""}`}
                        onClick={() => onSelectCategory("Tất cả")}
                    >
                        BÓNG ĐÁ
                    </Link>
                    {!location.pathname.startsWith("/bong-da") && (
                        <>
                            <Link
                                to="/the-thao"
                                className={`nav-item ${location.pathname.startsWith("/the-thao") ? "active" : ""}`}
                                onClick={() => onSelectCategory("Tất cả")}
                            >
                                CÁC MÔN THỂ THAO
                            </Link>
                            <Link
                                to="/su-kien"
                                className={`nav-item ${location.pathname.startsWith("/su-kien") ? "active" : ""}`}
                                onClick={() => onSelectCategory("Tất cả")}
                            >
                                SỰ KIỆN & CÔNG NGHỆ
                            </Link>
                        </>
                    )}
                    {location.pathname.startsWith("/bong-da") && categories.filter((c) => c !== "Tất cả").slice(0, 5).map((category) => (
                        <button
                            type="button"
                            key={category}
                            className={`nav-item ${location.pathname.startsWith("/bong-da") && selectedCategory === category ? "active" : ""}`}
                            onClick={() => {
                                onSelectCategory(category);
                                if (!location.pathname.startsWith("/bong-da")) {
                                    navigate("/bong-da");
                                }
                            }}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </nav>
        </header>
    );
};
export default Header;


