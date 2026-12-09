import { User } from "../types/types";

export interface CommentItem {
    id: string;
    articleKey: string;
    userId: string;
    userName: string;
    content: string;
    createdAt: string;
}

const COMMENTS_PREFIX = "comments_";

function getCommentsKey(articleKey: string): string {
    return `${COMMENTS_PREFIX}${articleKey}`;
}

export function getComments(articleKey: string): CommentItem[] {
    if (!articleKey) return [];
    try {
        const raw = localStorage.getItem(getCommentsKey(articleKey));
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export function addComment(articleKey: string, user: User, content: string): CommentItem[] {
    const trimmed = content.trim();
    if (!articleKey || !trimmed) return getComments(articleKey);

    const newComment: CommentItem = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        articleKey,
        userId: user.id,
        userName: user.fullName || user.username,
        content: trimmed,
        createdAt: new Date().toISOString()
    };

    const nextList = [newComment, ...getComments(articleKey)];
    try {
        localStorage.setItem(getCommentsKey(articleKey), JSON.stringify(nextList));
    } catch {
    }
    return nextList;
}

export function deleteComment(articleKey: string, commentId: string, userId: string): CommentItem[] {
    const nextList = getComments(articleKey).filter(
        (c) => !(c.id === commentId && c.userId === userId)
    );
    try {
        localStorage.setItem(getCommentsKey(articleKey), JSON.stringify(nextList));
    } catch {
    }
    return nextList;
}
