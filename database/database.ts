import * as Database from "better-sqlite3";
import * as interfaces from "./interfaces";
import * as path from "path";
import { randomUUID } from "crypto";

export class TaghaviReadOnlyDatabase {
    private db_path: string;
    private sql: Database.Database;

    constructor(){
        this.db_path = path.join(__dirname, "taghavi_dbs.db");
        this.sql = new Database(this.db_path, { timeout: 5000, readonly: true });
    }

    async getUsers(callback: (users: interfaces.User[]) => void){
        let out = this.sql.prepare("SELECT * FROM users").all();
        let real: interfaces.User[] = [];

        for (const user of out as any){
            user.settings = JSON.parse(user.settings);
            real.push(user);
        }

        return callback(real);
    }

    async doesExist(id: number, callback: (user: interfaces.User | null) => void){
        await this.getUsers(async (users) => {
            for (const user of users){
                if (user.id == id){
                    return callback(user);
                }
            }

            return callback(null);
        })
    }

    async getAdmins(callback: (admins: interfaces.User[]) => void){
        await this.getUsers(async (users) => {
            let ads: interfaces.User[] = [];
            for (const user of users){
                if (user.settings.is_admin){
                    ads.push(user);
                }
            }

            return callback(ads);
        })
    }

    async getOnlyAdmins(callback: (admins: number[]) => void){
        await this.getUsers(async (users) => {
            let ads: number[] = [];
            for (const user of users){
                if (user.settings.is_admin){
                    ads.push(user.id);
                }
            }

            return callback(ads);
        })
    }

    async getMedias(callback: (medias: interfaces.Media[]) => void){
        return callback(this.sql.prepare("SELECT * FROM medias").all() as interfaces.Media[]);
    }

    async getMediaById(id: string, callback: (media: interfaces.Media | null) => void){
        await this.getMedias(async (medias) => {
            for (const media of medias){
                if (media.id == id){
                    return callback(media);
                }
            }

            return callback(null);
        })
    }

    async getMediaByFileId(file_id: string, callback: (media: interfaces.Media | null) => void){
        await this.getMedias(async (medias) => {
            for (const media of medias){
                if (media.file_id == file_id){
                    return callback(media);
                }
            }

            return callback(null);
        })
    }

    async getKeys(callback: (keys: interfaces.KeyWord[]) => void){
        return callback(this.sql.prepare("SELECT * FROM keywords").all() as interfaces.KeyWord[]);
    }

    async getKeyByWord(word: string, callback: (key: interfaces.KeyWord | null) => void){
        await this.getKeys(async (keys) => {
            for (const key of keys){
                if (key.word == word){
                    return callback(key);
                }
            }

            return callback(null);
        })
    }

    async getMovies(callback: (movies: interfaces.Movie[]) => void){
        return callback(this.sql.prepare("SELECT * FROM movies").all() as interfaces.Movie[]);
    }

    async getMovieById(id: string, callback: (movie: interfaces.Movie | null) => void){
        await this.getMovies(async (movies) => {
            for (const movie of movies){
                if (movie.id == id){
                    return callback(movie);
                }
            }

            return callback(null);
        })
    }

    async getMovieByFileId(file_id: string, callback: (movie: interfaces.Movie | null) => void){
        await this.getMovies(async (movies) => {
            for (const movie of movies){
                if (movie.file_id == file_id){
                    return callback(movie);
                }
            }

            return callback(null);
        })
    }

    async getArchives(callback: (archives: interfaces.Archive[]) => void){
        return callback(this.sql.prepare("SELECT * FROM archives").all() as interfaces.Archive[]);
    }

    async getArchiveById(id: string, callback: (archive: interfaces.Archive | null) => void){
        await this.getArchives(async (archives) => {
            for (const archive of archives){
                if (archive.id == id){
                    return callback(archive);
                }
            }

            return callback(null);
        })
    }

    async getArchiveByFileId(file_id: string, callback: (archive: interfaces.Archive | null) => void){
        await this.getArchives(async (archives) => {
            for (const archive of archives){
                if (archive.file_id == file_id){
                    return callback(archive);
                }
            }

            return callback(null);
        })
    }
}

export class TaghaviDatabase {
    private db_path: string;
    private sql: Database.Database;
    private reader: TaghaviReadOnlyDatabase;

    constructor(){
        this.db_path = path.join(__dirname, "taghavi_dbs.db");
        this.sql = new Database(this.db_path, { timeout: 5000 });
        this.reader = new TaghaviReadOnlyDatabase();
        this.setup();
    }

    get uuid(){
        return randomUUID().split("-")[0];
    }

    setup(){
        this.sql.exec("CREATE TABLE IF NOT EXISTS users (id INT PRIMARY KEY, settings TEXT)");
        this.sql.exec("CREATE TABLE IF NOT EXISTS medias (id TEXT PRIMARY KEY, file_id TEXT, title TEXT, type TEXT)");
        this.sql.exec("CREATE TABLE IF NOT EXISTS keywords (key TEXT, media_id TEXT)")
        this.sql.exec("CREATE TABLE IF NOT EXISTS movies (id TEXT, file_id TEXT)");
        this.sql.exec("CREATE TABLE IF NOT EXISTS archives (id TEXT, file_id TEXT)");
    }

    async add(id: number){
        await this.reader.doesExist(id, async (data) => {
            if (data != null){return;}
            
            let pre = this.sql.prepare("INSERT INTO users (id, settings) VALUES (?, ?)");
            pre.run(id, JSON.stringify({ is_admin: false, role: "member" }));

            return;
        })
    }

    async admin(id: number, role: "main" | "guard", callback: (response: any) => void){
        await this.reader.doesExist(id, async (data) => {
            if (!data){
                return callback({ status: false, message: "این کسخل هنوز استارت نکرده, بی خرد" });
            }

            await this.reader.getOnlyAdmins(async (admins) => {
                if (admins.includes(id)){
                    return callback({ status: false, message: "این کسکش بی ادب ادمینه !" });
                }

                data.settings.is_admin = true;
                data.settings.role = role;
                let pre = this.sql.prepare("UPDATE users SET settings = ? WHERE id = ?");
                pre.run(JSON.stringify(data.settings), id);
                return callback({ status: true, message: "ادمین شدی گوه !‌" });
            })
        })
    }

    async removeadmin(id: number, callback: (response: any) => void){
        await this.reader.doesExist(id, async (data) => {
            if (!data){
                return callback({ status: false, message: "این کسخل هنوز استارت نکرده, بی خرد" });
            }

            await this.reader.getOnlyAdmins(async (admins) => {
                if (!admins.includes(id)){
                    return callback({ status: false, message: "این کسکش بی ادب ادمین نیست !" });
                }

                data.settings.is_admin = false;
                data.settings.role = "member";
                let pre = this.sql.prepare("UPDATE users SET settings = ? WHERE id = ?");
                pre.run(JSON.stringify(data.settings), id);
                return callback({ status: true, message: "دیگه ادمین نیستی بی خاصیت" });
            })
        })
    }

    // overloads
    removemedia(file_id: string, callback: (data: any) => void): Promise<void>;
    removemedia(id: string, callback: (data: any) => void): Promise<void>;

    async removemedia(...args: any[]){
        if (args[0].length == 8){ // means its an id
            await this.reader.getMediaById(args[0], async (media) => {
                if (!media){
                    return args[1]({ status: false, message: "چیزی پیدا نشد ابله" });
                }

                let pre = this.sql.prepare("DELETE FROM medias WHERE id = ?");
                pre.run(args[0]);
                return args[1]({ status: true, message: "مدیا پاک شعد" });
            })
        } else if (args[0].length > 8){ // means its file_id
            await this.reader.getMediaByFileId(args[0], async (media) => {
                if (!media){
                    return args[1]({ status: false, message: "چیزی پیدا نشد ابله" });
                }

                let pre = this.sql.prepare("DELETE FROM medias WHERE file_id = ?");
                pre.run(args[0]);
                return args[1]({ status: true, message: "مدیا پاک شعد" });
            })
        }
    }

    async addmedia(file_id: string, title: string, type: "video" | "photo" | "audio" | "animation" | "text", callback: (data: any) => void){
        await this.reader.getMediaByFileId(file_id, async (media) => {
            if (media){
                return await this.removemedia(
                    file_id,
                    async (_) => { await this.addmedia(file_id, title, type, (__) => { callback(__) }) }
                )
            }

            if (type == "text"){
                file_id = ""; // title;
            }

            const theid = this.uuid;
            let pre = this.sql.prepare("INSERT INTO medias (id, file_id, title, type) VALUES (?, ?, ?, ?)");
            pre.run(theid, file_id, title, type);

            return callback({ status: true, message: "مدیا با موفقیت جایگذاری شوود", theid });
        })
    }


    async removekey(word: string, callback: (data: any) => void){
        await this.reader.getKeyByWord(word, async (key) => {
            if (!key){
                return callback({ status: false, message: "همچین کلیدی وجود نداره کسخللل" });
            }

            let pre = this.sql.prepare("DELETE FROM keywords WHERE word = ?");
            pre.run(word);

            return callback({ status: true, message: "کلید با موفقیت حذف شد کسخللللللل" });
        })
    }

    async addkey(word: string, media_id: string, callback: (data: any) => void){
        await this.reader.getKeyByWord(word, async (key) => {
            if (key){
                await this.removekey(word, async (_) => { await this.addkey(word, media_id, (__) => { callback(__) }) });
            }

            let pre = this.sql.prepare("INSERT INTO keywords (word, media_id) VALUES (?, ?)");
            pre.run(word, media_id);

            return callback({ status: true, message: `کلید ${word} گذاشته شدههیهههه` });
        })
    }

    async removemovie(id: string, callback: (data: any) => void){
        await this.reader.getMovieById(id, async (movie) => {
            if (!movie){
                return callback({ status: false, message: "همچین فیلمی وجود نداره احمقه نادان" });
            }

            let pre = this.sql.prepare("DELETE FROM movies WHERE id = ?");
            pre.run(id);

            return callback({ status: true, message: "فیلم با موفقیت حذف شد بععع" });
        })
    }

    async addmovie(file_id: string, callback: (data: any) => void){
        await this.reader.getMovieByFileId(file_id, async (movie) => {
            if (movie){
                await this.removemovie(movie.id, async (_) => {
                    await this.addmovie(file_id, (__) => { callback(__) })
                })
            }

            const theu = this.uuid;
            let pre = this.sql.prepare("INSERT INTO movies (id, file_id) VALUES (?, ?)");
            pre.run(theu, file_id);

            return callback({ status: true, id: theu, message: "فیللمممم جدید ثبتت شد" });
        })
    }

    async removearchive(id: string, callback: (data: any) => void){
        await this.reader.getArchiveById(id, async (archive) => {
            if (!archive){
                return callback({ status: false, message: "همچین فیلمی وجود نداره کسخل" });
            }

            let pre = this.sql.prepare("DELETE FROM archives WHERE id = ?");
            pre.run(id);

            return callback({ status: true, message: "فیلم با موفقیت حذف شد هیمممممم" });
        })
    }

    async addarchive(file_id: string, callback: (data: any) => void){
        await this.reader.getArchiveByFileId(file_id, async (archive) => {
            if (archive){
                await this.removearchive(archive.id, async (_) => {
                    await this.addarchive(file_id, (__) => { callback(__) })
                })
            }

            const theu = this.uuid;
            let pre = this.sql.prepare("INSERT INTO archives (id, file_id) VALUES (?, ?)");
            pre.run(theu, file_id);

            return callback({ status: true, id: theu, message: "فیللمممم جدید ثبتت شد" });
        })
    }
}
