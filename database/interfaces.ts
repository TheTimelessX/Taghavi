export interface User {
    id: number;
    settings: {
        is_admin: boolean;
        role: "main" | "guard" | "member";
    };
}

export interface Media {
    id: string;
    file_id: string;
    title: string;
    type: "video" | "photo" | "audio" | "animation" | "text";
}

export interface KeyWord {
    word: string;
    media_id: string;
}

export interface Movie {
    id: string;
    file_id: string;
}

export interface Archive extends Movie {}