import React, { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
    setSelectedCategory,
    setSearch,
    setSelectedArticle,
    fetchNews,
    RootState,
    AppDispatch
} from "./pages/store";
import Header from "./components/header";
import Footer from "./components/footer";
import Home from "./pages/home";
import Football from "./pages/football/football";
import Detail from "./pages/detail";
import SportsHome from "./pages/sports/SportsHome.tsx";
import SportDetail from "./pages/sports/SportDetail";
import Events from "./pages/events/events";
import Esports from "./pages/events/esports";
import XeCongNghe from "./pages/events/xe-cong-nghe";
import EventDetailPage from "./pages/events/EventDetailPage";
import SportArticlePage from "./pages/sports/SportArticlePage";
import { NewsItem } from "./types/types";
import { FootBall } from "./config/football";
import { ALL_CATEGORIES } from "./config/categories";
import { getLiveCategoriesFromHomeRSS } from "./services/rssServices";
import ScrollToTop from "./components/ScrollToTop";

const AppContent: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const location = useLocation();
    const { items: news, loading, selectedCategory, search, selectedArticle } = useSelector(
        (state: RootState) => state.news
    );
    const [dynamicCats, setDynamicCats] = useState<string[]>([]);

    useEffect(() => {
        dispatch(fetchNews(ALL_CATEGORIES));
        getLiveCategoriesFromHomeRSS().then((cats) => {
            if (cats && cats.length > 0) {
                setDynamicCats(cats);
            }
        });
    }, [dispatch]);

    const footballNews = useMemo(() => {
        const fbNames = new Set(FootBall.map((c) => c.name));
        return news.filter((item) => !item.category || fbNames.has(item.category));
    }, [news]);

    const categories = useMemo(() => {
        const list = dynamicCats.length > 0 ? dynamicCats : FootBall.map((cat) => cat.name);
        const filtered = list.filter((cat) => cat !== "Trang chủ / Tổng hợp");
        return ["Tất cả", ...filtered];
    }, [dynamicCats]);

    const handleSelectCategory = (category: string) => {
        dispatch(setSelectedCategory(category));
        dispatch(setSelectedArticle(null));
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSearchChange = (value: string) => {
        dispatch(setSearch(value));
    };

    const handleArticleClick = (article: NewsItem) => {
        dispatch(setSelectedArticle(article));
        navigate("/chi-tiet");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleBackHome = () => {
        dispatch(setSelectedArticle(null));
        navigate(-1);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const isEventsRoute = location.pathname.startsWith("/su-kien");
    if (loading && news.length === 0 && !isEventsRoute) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Đang tải tin tức Thể Thao 247...</p>
            </div>
        );
    }

    return (
        <div className="thethao247-app">
            <Header
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectCategory}
                search={search}
                onSearchChange={handleSearchChange}
                categories={categories}
                onArticleClick={handleArticleClick}
            />

            <Routes>
                <Route
                    path="/"
                    element={
                        <Home
                            news={news}
                            search={search}
                            onArticleClick={handleArticleClick}
                        />
                    }
                />
                <Route
                    path="/bong-da"
                    element={
                        <Football
                            news={footballNews}
                            selectedCategory={selectedCategory}
                            onSelectCategory={handleSelectCategory}
                            search={search}
                            onArticleClick={handleArticleClick}
                        />
                    }
                />
                <Route
                    path="/the-thao"
                    element={
                        <SportsHome
                            search={search}
                            onArticleClick={handleArticleClick}
                        />
                    }
                />
                <Route
                    path="/su-kien"
                    element={<Events search={search} />}
                />
                <Route
                    path="/su-kien/esports"
                    element={<Esports search={search} />}
                />
                <Route
                    path="/su-kien/xe-cong-nghe"
                    element={<XeCongNghe search={search} />}
                />
                <Route
                    path="/su-kien/chi-tiet"
                    element={<EventDetailPage />}
                />
                <Route
                    path="/chi-tiet"
                    element={
                        <Detail
                            article={selectedArticle}
                            onBack={handleBackHome}
                            onSelectArticle={handleArticleClick}
                            allNews={news}
                        />
                    }
                />
                <Route
                    path="/the-thao/:slug"
                    element={
                        <SportDetail
                            search={search}
                            onArticleClick={handleArticleClick}
                        />
                    }
                />
                <Route path="/the-thao/bai-viet" element={<SportArticlePage />} />
            </Routes>

            <Footer />
            <ScrollToTop/>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <BrowserRouter>
            <AppContent />
        </BrowserRouter>
    );
};

export default App;