// "Bóng đá Việt Nam!" -> "bong da viet nam" (để tìm kiếm không phân biệt dấu, chữ hoa/thường)
export function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

// "17 giờ", "5 phút", "2 ngày"; quá 7 ngày thì hiện ngày tháng
export function relativeTime(pubDate: string | null, now: Date = new Date()): string {
    if (!pubDate) return "";
    const time = Date.parse(pubDate);
    if (Number.isNaN(time)) return "";
    const minutes = Math.floor(Math.max(0, now.getTime() - time) / 60000);
    if (minutes < 1) return "Vừa xong";
    if (minutes < 60) return `${minutes} phút`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ngày`;
    const d = new Date(time);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// "00:20 - 09/11/2026"
export function formatDateTime(pubDate: string | null): string {
    if (!pubDate) return "";
    const d = new Date(pubDate);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())} - ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export type TimeBucket = "Hôm nay" | "Hôm qua" | "7 ngày qua" | "Cũ hơn" | "Không rõ ngày";
export const TIME_BUCKETS: TimeBucket[] = ["Hôm nay", "Hôm qua", "7 ngày qua", "Cũ hơn", "Không rõ ngày"];

export function getTimeBucket(pubDate: string | null, now: Date = new Date()): TimeBucket {
    const time = pubDate ? Date.parse(pubDate) : NaN;
    if (Number.isNaN(time)) return "Không rõ ngày";
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const day = 24 * 60 * 60 * 1000;
    if (time >= startOfToday) return "Hôm nay";
    if (time >= startOfToday - day) return "Hôm qua";
    if (time >= startOfToday - 7 * day) return "7 ngày qua";
    return "Cũ hơn";
}

export function authorInitial(name: string): string {
    const trimmed = name.trim();
    return trimmed === "" ? "?" : trimmed.charAt(0).toUpperCase();
}

const AVATAR_COLORS = ["#254892", "#2e7d32", "#c62828", "#6a1b9a", "#ef6c00", "#00838f", "#455a64"];
export function avatarColor(name: string): string {
    let sum = 0;
    for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
    return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

// Đường dẫn trang chi tiết của Người 3 (bài được nhận diện theo địa chỉ gốc)
export function detailPath(link: string): string {
    return "/su-kien/chi-tiet?url=" + encodeURIComponent(link);
}
