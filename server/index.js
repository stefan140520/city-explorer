import express from "express";
import cors from "cors";
import pool from "./db.js";
import auth from "./rute/auth.js";
import { cereToken } from "./autentificare.js";

// Fără cheie, jwt.sign ar arunca „secretOrPrivateKey must have a value” abia la prima autentificare
if (!process.env.JWT_SECRET) {
  console.error("Lipsește JWT_SECRET din .env (serverul se pornește cu --env-file=.env).");
  process.exit(1);
}

const app = express();

// 1. Middleware care tipărește fiecare cerere în terminal (secțiunea 3.1)
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

// 2. CORS și parsare JSON
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

// 3. Middleware de jurnalizare în baza de date (tabela jurnal)
function jurnal(req, res, next) {
  const start = performance.now();
  res.on("finish", () => {
    const durata = Number((performance.now() - start).toFixed(2));
    pool
      .query(
        "INSERT INTO jurnal (metoda, cale, status, durata_ms) VALUES (?, ?, ?, ?)",
        [req.method, req.originalUrl, res.statusCode, durata]
      )
      .catch((err) => console.error("Eroare jurnal:", err.message));
  });
  next();
}
app.use(jurnal);

// Laboratorul 6: conturile. Montat după express.json(), altfel req.body ar fi undefined.
app.use("/api/auth", auth);

// 4. Ruta de ecou (Exercițiul 1)
app.all("/api/ecou/:id", (req, res) => {
  res.json({
    params: req.params,
    query: req.query,
    body: req.body,
  });
});

// 5. Ruta pentru cifrele panoului / rezumatului (Exercițiul 3)
app.get("/api/statistici", async (req, res, next) => {
  try {
    const [[row]] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN vizitat = 0 THEN 1 ELSE 0 END) AS nevizitate,
        COALESCE(SUM(CASE WHEN vizitat = 0 THEN zile ELSE 0 END), 0) AS zile_nevizitate
      FROM destinatii
    `);
    res.json({
      total: Number(row.total),
      nevizitate: Number(row.nevizitate || 0),
      zile: Number(row.zile_nevizitate || 0),
    });
  } catch (err) {
    next(err);
  }
});

// 6. Rutele CRUD pentru /api/destinatii (inclusiv căutare ?oras=...)
// Citirea (GET) este publică; POST, PATCH și DELETE trec întâi prin cereToken.
app.get("/api/destinatii", async (req, res, next) => {
  try {
    const { oras } = req.query;
    if (oras) {
      const [rows] = await pool.query(
        "SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE oras = ?",
        [oras]
      );
      return res.json(rows);
    }
    const [rows] = await pool.query(
      "SELECT id, oras, tara, zile, vizitat FROM destinatii ORDER BY id ASC"
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.post("/api/destinatii", cereToken, async (req, res, next) => {
  try {
    const { oras, tara, zile, vizitat } = req.body ?? {};
    if (typeof oras !== "string" || oras.trim().length < 2) {
      return res.status(400).json({ error: "Orașul are cel puțin două caractere." });
    }
    if (typeof tara !== "string" || tara.trim() === "") {
      return res.status(400).json({ error: "Țara este obligatorie." });
    }
    const z = Number(zile);
    if (!Number.isInteger(z) || z < 1 || z > 30) {
      return res.status(400).json({ error: "Numărul de zile este între 1 și 30." });
    }

    const v = vizitat ? 1 : 0;
    const [result] = await pool.query(
      "INSERT INTO destinatii (oras, tara, zile, vizitat) VALUES (?, ?, ?, ?)",
      [oras.trim(), tara.trim(), z, v]
    );

    res.status(201).json({
      id: result.insertId,
      oras: oras.trim(),
      tara: tara.trim(),
      zile: z,
      vizitat: Boolean(v),
    });
  } catch (err) {
    next(err);
  }
});

app.patch("/api/destinatii/:id", cereToken, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Id invalid" });
    }

    const [existente] = await pool.query("SELECT * FROM destinatii WHERE id = ?", [id]);
    if (existente.length === 0) {
      return res.status(404).json({ error: "Destinația nu există" });
    }

    const nouVizitat =
      req.body?.vizitat !== undefined ? (req.body.vizitat ? 1 : 0) : existente[0].vizitat;

    await pool.query("UPDATE destinatii SET vizitat = ? WHERE id = ?", [nouVizitat, id]);
    const [[actualizat]] = await pool.query("SELECT * FROM destinatii WHERE id = ?", [id]);

    res.json({ ...actualizat, vizitat: Boolean(actualizat.vizitat) });
  } catch (err) {
    next(err);
  }
});

app.delete("/api/destinatii/:id", cereToken, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Id invalid" });
    }
    const [result] = await pool.query("DELETE FROM destinatii WHERE id = ?", [id]);
    // DELETE pe un id inexistent nu e eroare pentru bază: șterge zero rânduri
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Destinația nu există" });
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// 7. Ruta de raport pentru jurnal (Exercițiul 4 - parametrizată cu ?)
app.get("/api/jurnal/raport", async (req, res, next) => {
  try {
    const { metoda } = req.query;
    let sql = `
      SELECT metoda, cale, COUNT(*) AS cereri, ROUND(AVG(durata_ms), 2) AS medie_ms
      FROM jurnal
    `;
    if (metoda) {
      sql += ` WHERE metoda = '${metoda}'`;
    }
    sql += " GROUP BY metoda, cale ORDER BY cereri DESC";

    const [rows] = await pool.query(sql);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Tratare 404 și erori
app.use((req, res) => {
  res.status(404).json({ error: "Ruta nu există" });
});

app.use((err, req, res, next) => {
  // Erorile clientului au deja un cod 4xx în err.status (de exemplu express.json()
  // la un corp care nu e JSON valid, sau la un corp prea mare). Nu sunt erori ale serverului.
  const status = err.status ?? err.statusCode ?? 500;
  if (status >= 400 && status < 500) {
    const mesaj =
      err.type === "entity.parse.failed" ? "Corpul cererii nu este JSON valid." : err.message;
    return res.status(status).json({ error: mesaj });
  }

  console.error(err);
  res.status(500).json({ error: "Eroare internă de server" });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Server pornit pe http://localhost:${PORT}`);
});