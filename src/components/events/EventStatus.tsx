import React from "react";

// Thông báo khi đang tải, khi tất cả feed lỗi, hoặc khi chỉ một số feed lỗi
export const EventLoading: React.FC = () => <p className="ev-state">Đang tải tin tức...</p>;

export const EventError: React.FC<{ failedFeeds: string[]; onRetry: () => void }> = ({ failedFeeds, onRetry }) => (
    <div className="ev-state">
        <p>Không tải được tin tức.</p>
        <p className="ev-state-detail">Các feed lỗi: {failedFeeds.join(", ")}</p>
        <button type="button" className="ev-retry" onClick={onRetry}>Thử lại</button>
    </div>
);

export const FailedFeedsNotice: React.FC<{ failedFeeds: string[]; onRetry: () => void }> = ({ failedFeeds, onRetry }) =>
    failedFeeds.length === 0 ? null : (
        <div className="ev-notice">
            Chưa tải được: {failedFeeds.join(", ")}.{" "}
            <button type="button" onClick={onRetry}>Thử lại</button>
        </div>
    );
