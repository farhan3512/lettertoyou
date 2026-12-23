const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { nanoid } = require("nanoid");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "letters.json");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "{}");

app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, "public")));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "");
    cb(null, `${nanoid(12)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024, files: 7 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(image\/(jpeg|png|webp|gif)|audio\/(mpeg|mp3|ogg|wav|mp4|aac))$/i.test(file.mimetype);
    cb(ok ? null : new Error("Only JPG, PNG, WEBP, GIF images and common audio files are allowed."), ok);
  }
});
const readDB = () => JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
const writeDB = (db) => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

app.post("/api/letters", upload.array("files", 7), (req, res) => {
  try {
    const payload = JSON.parse(req.body.letter || "{}");
    if (!payload.message || !payload.recipient) return res.status(400).json({ error: "Please add a recipient and message." });
    const files = (req.files || []).map(f => ({
      name: f.originalname,
      url: `/uploads/${f.filename}`,
      type: f.mimetype
    }));
    const letter = {
      id: nanoid(10), recipient: String(payload.recipient).slice(0, 80),
      sender: String(payload.sender || "").slice(0, 80),
      message: String(payload.message).slice(0, 20000),
      template: payload.template || "blush", color: payload.color || "#b85c75",
      font: payload.font || "serif", music: files.find(f => f.type.startsWith("audio/"))?.url || "",
      photos: files.filter(f => f.type.startsWith("image/")).map(f => f.url),
      createdAt: new Date().toISOString()
    };
    const db = readDB(); db[letter.id] = letter; writeDB(db);
    res.json({ id: letter.id, url: `${req.protocol}://${req.get("host")}/letter/${letter.id}` });
  } catch (e) { res.status(400).json({ error: e.message || "Could not publish letter." }); }
});

app.get("/api/letters/:id", (req, res) => {
  const letter = readDB()[req.params.id];
  if (!letter) return res.status(404).json({ error: "This letter could not be found." });
  res.json(letter);
});
app.get("/letter/:id", (_req, res) => res.sendFile(path.join(__dirname, "public", "view.html")));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.use((err, _req, res, _next) => res.status(400).json({ error: err.message || "Upload failed." }));
app.listen(PORT, () => console.log(`Lettertoyou is running at http://localhost:${PORT}`));