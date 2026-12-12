export function timeAgo(date: string | null): string {
    if (!date) return '';
    const time = Date.parse(date);
    if (Number.isNaN(time) || time <= 0) return '';

    const seconds = Math.floor((Date.now() - time) / 1000);
    if (seconds < 60) return 'Vừa xong';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ngày trước`;
    return new Date(time).toLocaleDateString('vi-VN');
}