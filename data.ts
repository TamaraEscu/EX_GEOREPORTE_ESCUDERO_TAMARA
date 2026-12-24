import * as SQLite from "expo-sqlite";
export const states = ["Pendiente", "En revisión", "Resuelto"] as const;
export const categories = [
  "Calzada",
  "Alumbrado",
  "Basura",
  "Señalética",
  "Agua",
  "Otra",
];
export type ReportStatus = (typeof states)[number];
export type Report = {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: ReportStatus;
  photo: string;
  location: string;
  date: number;
};
export const blank: Report = {
  id: 0,
  title: "",
  description: "",
  category: "",
  priority: "Media",
  status: "Pendiente",
  photo: "",
  location: "",
  date: 0,
};

let connection: SQLite.SQLiteDatabase | undefined;
function database() {
  if (connection) return connection;
  const db = SQLite.openDatabaseSync("georeporte.db");
  db.execSync(
    "CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, body TEXT NOT NULL)",
  );
  connection = db;
  return db;
}
export const storage = {
  list(owner: string) {
    return database()
      .getAllSync<{ id: number; body: string }>(
        "SELECT id,body FROM reports WHERE owner=? ORDER BY id DESC",
        owner,
      )
      .map((row) => ({ ...JSON.parse(row.body), id: row.id }) as Report);
  },
  save(owner: string, r: Report) {
    const body = JSON.stringify({
      ...r,
      title: r.title.trim(),
      description: r.description.trim(),
      date: r.date || Date.now(),
    });
    if (r.id)
      database().runSync(
        "UPDATE reports SET body=? WHERE owner=? AND id=?",
        body,
        owner,
        r.id,
      );
    else
      database().runSync(
        "INSERT INTO reports(owner,body) VALUES (?,?)",
        owner,
        body,
      );
  },
  remove(owner: string, id: number) {
    database().runSync("DELETE FROM reports WHERE owner=? AND id=?", owner, id);
  },
};
