import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import { config } from "../config";

async function main() {
  const databaseDir = path.resolve(__dirname, "../../../database");
  const files = [
    "01_sirebar_esquema_original.sql",
    "02_web_migration.sql",
    "03_seed.sql",
    "04_disponibilidad_diaria.sql",
  ];

  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
    charset: "utf8mb4",
  });

  try {
    for (const file of files) {
      const fullPath = path.join(databaseDir, file);
      if (!fs.existsSync(fullPath)) {
        throw new Error(`No existe el archivo ${fullPath}`);
      }
      const sql = fs.readFileSync(fullPath, "utf8");
      process.stdout.write(`→ Ejecutando ${file} ... `);
      await connection.query(sql);
      console.log("OK");
    }
    console.log("\nBase de datos lista: " + config.db.database);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error("\nError al preparar la base de datos:", error.message);
  process.exit(1);
});
