import React from "react";
import { EVENT_PAGES } from "../../config/eventPages";
import EventListPage from "./EventListPage";

// Trang tin sự kiện thể thao (SEA Games, World Cup, AFF Cup, Asian Cup, Olympic, U23)
const Events: React.FC<{ search: string }> = ({ search }) => (
    <EventListPage page={EVENT_PAGES.events} search={search} />
);

export default Events;
