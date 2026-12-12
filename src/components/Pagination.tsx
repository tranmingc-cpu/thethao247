import React from "react";
import "./Pagination.css";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;

    const getPages = (): (number | "...")[] => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages: (number | "...")[] = [1];
        if (currentPage > 3) pages.push("...");
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        if (currentPage < totalPages - 2) pages.push("...");
        pages.push(totalPages);
        return pages;
    };

    const handleChange = (page: number) => {
        if (page < 1 || page > totalPages || page === currentPage) return;
        onPageChange(page);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <div className="pagination-bar">
            <button
                type="button"
                className="page-btn"
                disabled={currentPage === 1}
                onClick={() => handleChange(currentPage - 1)}
            >
                « Trước
            </button>
            {getPages().map((p, idx) =>
                p === "..." ? (
                    <span key={`dots-${idx}`} className="page-dots">...</span>
                ) : (
                    <button
                        type="button"
                        key={p}
                        className={`page-btn ${currentPage === p ? "active" : ""}`}
                        onClick={() => handleChange(p)}
                    >
                        {p}
                    </button>
                )
            )}
            <button
                type="button"
                className="page-btn"
                disabled={currentPage === totalPages}
                onClick={() => handleChange(currentPage + 1)}
            >
                Sau »
            </button>
        </div>
    );
};

export default Pagination;
