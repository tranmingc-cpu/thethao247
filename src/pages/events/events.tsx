import React from "react";
import { EVENT_PAGES } from "../../config/eventPages";
import EventListPage from "./EventListPage";

const Events: React.FC<{ search: string }> = ({ search }) => (
    <EventListPage page={EVENT_PAGES.events} search={search} />
);

export default Events;
