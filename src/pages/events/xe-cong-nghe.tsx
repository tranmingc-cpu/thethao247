import React from "react";
import { EVENT_PAGES } from "../../config/eventPages";
import EventListPage from "./EventListPage";

// Trang Xe và Công nghệ
const XeCongNghe: React.FC<{ search: string }> = ({ search }) => (
    <EventListPage page={EVENT_PAGES["xe-cong-nghe"]} search={search} />
);

export default XeCongNghe;
