import React from "react";
import { NavLink } from "react-router-dom";
import { EVENT_PAGE_LIST } from "../../config/eventPages";

// Thanh điều hướng giữa 3 trang của Người 3: Sự kiện | Esports | Xe & Công nghệ
const EventSubNav: React.FC = () => (
    <nav className="ev-subnav" aria-label="Chuyên mục Người 3">
        {EVENT_PAGE_LIST.map((page) => (
            <NavLink
                key={page.key}
                to={page.path}
                end
                className={({ isActive }) => (isActive ? "ev-subnav-link active" : "ev-subnav-link")}
            >
                {page.label}
            </NavLink>
        ))}
    </nav>
);

export default EventSubNav;
