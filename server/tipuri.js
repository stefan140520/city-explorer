import pool from "./db.js";

const [[rand]] = await pool.query("SELECT id, vizitat FROM destinatii LIMIT 1");
const [[agregate]] = await pool.query(
  "SELECT COUNT(*) AS nr, SUM(zile) AS suma, AVG(zile) AS medie FROM destinatii"
);

const rezultate = [
  { camp: "id", valoare: rand.id, tip: typeof rand.id },
  { camp: "vizitat", valoare: rand.vizitat, tip: typeof rand.vizitat },
  { camp: "COUNT(*)", valoare: agregate.nr, tip: typeof agregate.nr },
  { camp: "SUM(zile)", valoare: agregate.suma, tip: typeof agregate.suma },
  { camp: "AVG(zile)", valoare: agregate.medie, tip: typeof agregate.medie },
];

console.table(rezultate);
await pool.end();