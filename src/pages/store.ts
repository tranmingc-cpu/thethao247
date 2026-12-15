import { configureStore, createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { getAllRSSNews } from "../services/rssServices";
import { NewsItem, RssCategory } from "../types/types";

export interface NewsState {
    items: NewsItem[];
    selectedArticle: NewsItem | null;
    loading: boolean;
    error: string | null;
    selectedCategory: string;
    search: string;
}

function loadSavedNews(): NewsItem[] {
    try {
        const raw = localStorage.getItem("cached_all_news");
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function loadSavedArticle(): NewsItem | null {
    try {
        const raw = localStorage.getItem("selected_article");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

const initialState: NewsState = {
    items: loadSavedNews(),
    selectedArticle: loadSavedArticle(),
    loading: false,
    error: null,
    selectedCategory: "Tất cả",
    search: ""
};

export const fetchNews = createAsyncThunk<
    NewsItem[],
    Pick<RssCategory, 'slug' | 'name' | 'rss'>[] | undefined
>("news/fetchNews", async (categories) => {
    return await getAllRSSNews(categories);
});

const newsSlice = createSlice({
    name: "news",
    initialState,
    reducers: {
        setSelectedCategory: (state, action: PayloadAction<string>) => {
            state.selectedCategory = action.payload;
        },
        setSearch: (state, action: PayloadAction<string>) => {
            state.search = action.payload;
        },
        setSelectedArticle: (state, action: PayloadAction<NewsItem | null>) => {
            state.selectedArticle = action.payload;
            try {
                if (action.payload) {
                    localStorage.setItem("selected_article", JSON.stringify(action.payload));
                } else {
                    localStorage.removeItem("selected_article");
                }
            } catch {
            }
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchNews.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchNews.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload;
                try {
                    localStorage.setItem("cached_all_news", JSON.stringify(action.payload));
                } catch {
                }
            })
            .addCase(fetchNews.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message || "Lỗi tải tin tức";
            });
    }
});

export const { setSelectedCategory, setSearch, setSelectedArticle } = newsSlice.actions;

export const store = configureStore({
    reducer: {
        news: newsSlice.reducer
    }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

