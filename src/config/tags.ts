export interface TagRule {
    keywords: string[];
    label: string;
    query: string;
}

export const ARTICLE_TAG_RULES: TagRule[] = [
    { keywords: ["ngoại hạng anh", "premier league", "arsenal", "liverpool", "chelsea", "man city", "mu "], label: "#NgoạiHạngAnh", query: "Ngoại hạng Anh" },
    { keywords: ["v-league", "việt nam", "vff"], label: "#ViệtNam", query: "Việt Nam" },
    { keywords: ["cúp c1", "champions league"], label: "#CúpC1", query: "Cúp C1" },
    { keywords: ["la liga", "real madrid", "barcelona"], label: "#LaLiga", query: "La Liga" },
    { keywords: ["chuyển nhượng", "chiêu mộ", "hợp đồng"], label: "#ChuyểnNhượng", query: "Chuyển nhượng" },
    { keywords: ["tennis", "quần vợt", "atp", "wta"], label: "#Tennis", query: "Tennis" },
    { keywords: ["golf", "pga"], label: "#Golf", query: "Golf" },
    { keywords: ["bóng rổ", "nba", "vba"], label: "#BóngRổ", query: "Bóng rổ" },
    { keywords: ["cầu lông", "bwf"], label: "#CầuLông", query: "Cầu lông" },
    { keywords: ["bóng chuyền"], label: "#BóngChuyền", query: "Bóng chuyền" },
    { keywords: ["võ thuật", "mma", "boxing", "ufc"], label: "#VõThuật", query: "Võ thuật" },
    { keywords: ["pickleball"], label: "#Pickleball", query: "Pickleball" },
    { keywords: ["esports", "lmht", "liên quân", "pubg", "valorant"], label: "#Esports", query: "Esports" },
    { keywords: ["ô tô", "xe máy", "xe điện", "siêu xe"], label: "#Xe", query: "Xe" },
    { keywords: ["công nghệ", "ai", "smartphone"], label: "#CôngNghệ", query: "Công nghệ" },
    { keywords: ["sea games"], label: "#SEAGames", query: "SEA Games" },
    { keywords: ["world cup"], label: "#WorldCup", query: "World Cup" },
    { keywords: ["aff cup"], label: "#AFFCup", query: "AFF Cup" },
    { keywords: ["asian cup"], label: "#AsianCup", query: "Asian Cup" },
    { keywords: ["olympic"], label: "#Olympic", query: "Olympic" },
    { keywords: ["u23"], label: "#U23ChâuÁ", query: "U23" }
];
