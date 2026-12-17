import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import { config } from "../config";

async function main() {
  const file = path.resolve(__dirname, "../../../database/03_seed.sql");
  const sql = fs.readFileSync(file, "utf8");
  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    multipleStatements: true,
    charset: "utf8mb4",
  });
  try {
    console.log("Cargando datos de demostración ...");
    await connection.query(sql);
    console.log("Datos de demostración cargados correctamente.");
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error("Error al cargar los datos:", error.message);
  process.exit(1);
});
