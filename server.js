
const express = require("express");
const multer = require("multer");
const path = require("path");
const { nanoid } = require("nanoid");

const app = express();
const PORT = process.env.PORT || 3000;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = "letter-uploads";

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error("Missing Supabase environment variables.");
}

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 7 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(image\/(jpeg|png|webp|gif)|audio\/(mpeg|mp3|ogg|wav|mp4|aac))$/i.test(file.mimetype);
    cb(ok ? null : new Error("Only JPG, PNG, WEBP, GIF images and common audio files are allowed."), ok);
  }
});

async function supabaseRequest(endpoint, options = {}) {
  const response = await fetch(`${SUPABASE_URL}${endpoint}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  let data;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.error || "Supabase request failed.");
  }

  return data;
}

async function uploadFile(file) {
  const ext = path.extname(file.originalname)
    .toLowerCase()
    .replace(/[^.a-z0-9]/g, "");

  const filename = `${nanoid(16)}${ext}`;
  const objectPath = encodeURIComponent(filename);

  await supabaseRequest(
    `/storage/v1/object/${BUCKET}/${objectPath}`,
    {
      method: "POST",
      headers: {
        "Content-Type": file.mimetype,
        "x-upsert": "false",
        "cache-control": "3600"
      },
      body: file.buffer
    }
  );

  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${objectPath}`;
}

app.post("/api/letters", upload.array("files", 7), async (req, res) => {
  try {
    const payload = JSON.parse(req.body.letter || "{}");

    if (!payload.message || !payload.recipient) {
      return res.status(400).json({
        error: "Please add a recipient and message."
      });
    }

    const files = [];

    for (const file of req.files || []) {
      const url = await uploadFile(file);
      files.push({ url, type: file.mimetype });
    }

    const letter = {
      id: nanoid(10),
      recipient: String(payload.recipient).slice(0, 80),
      sender: String(payload.sender || "").slice(0, 80),
      message: String(payload.message).slice(0, 20000),
      template: payload.template || "blush",
      color: payload.color || "#b85c75",
      font: payload.font || "serif",
      music: files.find(f => f.type.startsWith("audio/"))?.url || "",
      photos: files.filter(f => f.type.startsWith("image/")).map(f => f.url)
    };

    await supabaseRequest("/rest/v1/letters", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify(letter)
    });

    res.json({
      id: letter.id,
      url: `${req.protocol}://${req.get("host")}/letter/${letter.id}`
    });

  } catch (error) {
    console.error("Letter publishing error:", error);
    res.status(400).json({
      error: error.message || "Could not publish letter."
    });
  }
});

app.get("/api/letters/:id", async (req, res) => {
  try {
    const query = new URLSearchParams({
      id: `eq.${req.params.id}`,
      select: "*"
    });

    const letters = await supabaseRequest(
      `/rest/v1/letters?${query.toString()}`
    );

    if (!letters || letters.length === 0) {
      return res.status(404).json({
        error: "This letter could not be found."
      });
    }

    res.json(letters[0]);

  } catch (error) {
    console.error("Letter loading error:", error);
    res.status(500).json({
      error: "Could not load this letter."
    });
  }
});

app.get("/letter/:id", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "view.html"));
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({
    error: err.message || "Upload failed."
  });
});

app.listen(PORT, () => {
  console.log(`Lettertoyou is running on port ${PORT}`);
});
