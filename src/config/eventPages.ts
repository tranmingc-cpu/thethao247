import { EVENTS } from "./events";
import { RssCategory } from "../types/types";

// Cấu hình 3 trang của Người 3. Danh sách feed lấy từ config/events.ts (sửa feed ở đó, không sửa ở đây).

export type EventPageKey = "events" | "esports" | "xe-cong-nghe";

export interface EventPageConfig {
    key: EventPageKey;
    path: string;              // đường dẫn của trang
    label: string;             // chữ trên thanh điều hướng con
    title: string;
    intro: string;
    feeds: RssCategory[];      // các feed RSS của trang
}

function pick(slugs: string[]): RssCategory[] {
    return EVENTS.filter((feed) => slugs.includes(feed.slug));
}

export const EVENT_PAGES: Record<EventPageKey, EventPageConfig> = {
    events: {
        key: "events",
        path: "/su-kien",
        label: "Sự kiện",
        title: "Tin sự kiện thể thao",
        intro: "SEA Games, World Cup, AFF Cup, Asian Cup, Olympic, U23",
        feeds: pick(["sea-games", "world-cup", "aff-cup", "asian-cup", "olympic", "u23"]),
    },
    esports: {
        key: "esports",
        path: "/su-kien/esports",
        label: "Esports",
        title: "Esports",
        intro: "Tin tức thể thao điện tử",
        feeds: pick(["esports"]),
    },
    "xe-cong-nghe": {
        key: "xe-cong-nghe",
        path: "/su-kien/xe-cong-nghe",
        label: "Xe & Công nghệ",
        title: "Xe và Công nghệ",
        intro: "Tin xe cộ và công nghệ",
        feeds: pick(["xe", "cong-nghe"]),
    },
};

export const EVENT_PAGE_LIST: EventPageConfig[] = [EVENT_PAGES.events, EVENT_PAGES.esports, EVENT_PAGES["xe-cong-nghe"]];

// Giới thiệu và widget lịch thi đấu / bảng xếp hạng của từng giải.
// Chỉ khai báo khi đã biết đúng trang dữ liệu của giải. Không dùng chung URL giữa các giải.
export interface EventWidget {
    title: string;
    url: string;
    description: string;
    compact?: boolean;
}

export const EVENT_INTRO: Record<string, string> = {
    "Asian Cup": "Tin tức, lịch thi đấu, kết quả và bảng xếp hạng Vòng chung kết Asian Cup.",
    "World Cup": "Tin tức, lịch thi đấu, kết quả và bảng xếp hạng vòng loại World Cup 2026.",
    "U23 Châu Á": "Tin tức, lịch thi đấu, kết quả và bảng xếp hạng giải U23 châu Á.",
    "SEA Games": "Tin tức và thành tích của các đoàn thể thao tại Đại hội Thể thao Đông Nam Á.",
    "Olympic": "Tin tức và thành tích thể thao tại Thế vận hội Olympic.",
    "AFF Cup": "Tin mới nhất về bóng đá Đông Nam Á.",
    "Xe": "Tin tức ô tô, xe máy, xe điện và xu hướng ngành xe.",
    "Công nghệ": "Tin tức công nghệ, thiết bị và những xu hướng mới.",
};

export const EVENT_WIDGETS: Record<string, EventWidget[]> = {
    "Asian Cup": [
        { title: "Lịch thi đấu & kết quả Asian Cup", url: "https://thethao247.vn/livescores/chau-a/asian-cup/?box=&iframe=&limit=10&nocache=1", description: "Lịch thi đấu và kết quả của Asian Cup 2027." },
        { title: "Bảng xếp hạng Asian Cup", url: "https://thethao247.vn/livescores/chau-a/asian-cup/standings/?box=&iframe=&nocache=1&priority_table=F&round=2BlOBHpg", description: "Bảng xếp hạng các bảng đấu Asian Cup." },
    ],
    "World Cup": [
        { title: "Lịch thi đấu & kết quả World Cup", url: "https://thethao247.vn/livescores/the-gioi/world-championship/?box=&iframe=&limit=10&nocache=1", description: "Lịch thi đấu và kết quả vòng loại World Cup 2026." },
        { title: "Bảng xếp hạng World Cup", url: "https://thethao247.vn/livescores/the-gioi/world-championship/standings/?box=&iframe=&nocache=1", description: "Bảng xếp hạng các khu vực vòng loại World Cup." },
    ],
    "U23 Châu Á": [
        { title: "Lịch thi đấu & kết quả U23 Châu Á", url: "https://thethao247.vn/livescores/chau-a/afc-asian-cup-u23/?box=&iframe=&limit=10&nocache=1", description: "Lịch thi đấu và kết quả AFC Asian Cup U23." },
        { title: "Bảng xếp hạng U23 Châu Á", url: "https://thethao247.vn/livescores/chau-a/afc-asian-cup-u23/standings/?box=&iframe=&nocache=1", description: "Bảng xếp hạng các bảng đấu AFC Asian Cup U23.", compact: true },
    ],
};

// Bài thuộc chuyên mục U17 bị trộn vào feed Asian Cup: loại bỏ
export function isWrongArticle(article: { topics: string[]; link: string }): boolean {
    return article.topics.includes("Asian Cup") && article.link.toLowerCase().includes("/u17-asian-cup/");
}
