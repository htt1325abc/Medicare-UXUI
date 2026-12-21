"""Local-only React/SQLite demo. Start with python3 demo/server.py."""
import json
import sqlite3
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DB = ROOT / "medicare.sqlite"
PORT = 8765
HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}


@contextmanager
def database():
    db = sqlite3.connect(DB, timeout=3)
    db.execute("PRAGMA foreign_keys=ON")
    db.row_factory = sqlite3.Row
    try:
        with db:
            yield db
    finally:
        db.close()


def init():
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        if not db.execute("SELECT 1 FROM sqlite_master WHERE name='slots'").fetchone():
            db.execute("""CREATE TABLE slots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                time TEXT UNIQUE NOT NULL CHECK(time GLOB '[01][0-9]:[03]0' OR time GLOB '2[0-3]:[03]0')
            )""")
            db.execute("""CREATE TABLE appointments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slot_id INTEGER NOT NULL REFERENCES slots(id),
                status TEXT NOT NULL DEFAULT 'pending'
                CHECK(status IN ('pending','confirmed','cancelled','rejected','completed'))
            )""")
            db.execute("""CREATE UNIQUE INDEX one_booking ON appointments(slot_id)
                WHERE status NOT IN ('cancelled','rejected')""")
            db.executemany("INSERT INTO slots(time) VALUES (?)", [('08:00',),('08:30',),('09:30',),('10:00',),('13:30',)])


class Handler(BaseHTTPRequestHandler):
    def send(self, body, mime="application/json", status=200):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") not in HOSTS:
            return self.send_error(403)
        files = {"/": ("index.html", "text/html"), "/style.css": ("style.css", "text/css"),
                 "/bundle.js": ("bundle.js", "text/javascript")}
        if self.path in files:
            name, mime = files[self.path]
            return self.send((ROOT / name).read_bytes(), mime)
        if self.path != "/data":
            return self.send_error(404)
        try:
            with database() as db:
                db.execute("BEGIN")
                slots = [dict(r) for r in db.execute("SELECT * FROM slots ORDER BY time")]
                bookings = [dict(r) for r in db.execute("""SELECT a.*,s.time FROM appointments a
                    JOIN slots s ON s.id=a.slot_id ORDER BY a.id DESC""")]
            self.send({"slots":slots, "appointments":bookings})
        except sqlite3.Error:
            self.send({"error": "Không đọc được lịch."}, status=503)

    def do_POST(self):
        host = self.headers.get("Host")
        if host not in HOSTS or self.headers.get("Origin") != "http://" + host:
            return self.send_error(403)
        if self.headers.get_content_type() != "application/json":
            return self.send_error(415)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 0 < n <= 2048:
                return self.send_error(400)
            body = json.loads(self.rfile.read(n))
            if not isinstance(body, dict):
                return self.send_error(400)
            with database() as db:
                if self.path == "/slots" and isinstance(body.get("time"), str):
                    cursor = db.execute("INSERT INTO slots(time) VALUES (?)", (body["time"],))
                    key = cursor.lastrowid
                elif self.path == "/book" and type(body.get("slot_id")) is int:
                    cursor = db.execute("INSERT INTO appointments(slot_id) VALUES (?)", (body["slot_id"],))
                    key = cursor.lastrowid
                elif self.path == "/decide" and type(body.get("id")) is int:
                    key = body["id"]
                    status = body.get("status")
                    allowed = {"doctor": ("confirmed","rejected","completed"),
                               "admin": ("confirmed","rejected"), "patient": ("cancelled",)}
                    if status not in allowed.get(str(body.get("role")), ()):
                        return self.send_error(403)
                    expected = "confirmed" if status == "completed" else "pending"
                    cursor = db.execute("""UPDATE appointments SET status=? WHERE id=?
                        AND (status=? OR (status='confirmed' AND ?='cancelled'))""",
                        (status,key,expected,status))
                    if not cursor.rowcount:
                        return self.send({"error": "Lịch đã thay đổi. Hãy kiểm tra lại."}, status=409)
                else:
                    return self.send_error(400)
            self.send({"id": key})
        except sqlite3.IntegrityError:
            self.send({"error": "Khung giờ không hợp lệ hoặc đã được sử dụng."}, status=409)
        except (ValueError, OverflowError):
            self.send({"error": "Kiểm tra lại dữ liệu."}, status=400)
        except sqlite3.Error:
            self.send({"error": "Chưa thể ghi dữ liệu."}, status=503)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    init()
    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server:
        print(f"http://127.0.0.1:{PORT}  |  {DB}", flush=True)
        server.serve_forever()
