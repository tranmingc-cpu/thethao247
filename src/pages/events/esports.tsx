import React from "react";
import { EVENT_PAGES } from "../../config/eventPages";
import EventListPage from "./EventListPage";

const Esports: React.FC<{ search: string }> = ({ search }) => (
    <EventListPage page={EVENT_PAGES.esports} search={search} />
);

export default Esports;
