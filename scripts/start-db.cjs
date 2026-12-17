const net = require("net");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

function readEnvPort() {
  const envPath = path.resolve(__dirname, "../server/.env");
  if (!fs.existsSync(envPath)) return undefined;
  const content = fs.readFileSync(envPath, "utf8");
  const match = content.match(/^\s*DB_PORT\s*=\s*(\d+)\s*$/m);
  return match ? Number(match[1]) : undefined;
}

const port = Number(process.env.DB_PORT || readEnvPort() || 3307);
const host = process.env.DB_HOST || "127.0.0.1";
const mysqld = process.env.MYSQLD_PATH || "C:\\xampp\\mysql\\bin\\mysqld.exe";
const defaults = process.env.MYSQLD_DEFAULTS || "C:\\xampp\\mysql\\bin\\my.ini";

function listening() {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
    socket.setTimeout(1500, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

(async () => {
  if (await listening()) {
    console.log(`[db] MySQL/MariaDB ya está escuchando en ${host}:${port}.`);
    return;
  }

  if (!fs.existsSync(mysqld)) {
    console.error(`[db] No se encontró mysqld en: ${mysqld}`);
    console.error("[db] Inicia MySQL desde XAMPP o define MYSQLD_PATH/MYSQLD_DEFAULTS.");
    process.exit(1);
  }
  if (!fs.existsSync(defaults)) {
    console.error(`[db] No se encontró el archivo de configuración: ${defaults}`);
    process.exit(1);
  }

  console.log(`[db] Iniciando MySQL/MariaDB en ${host}:${port} ...`);
  const args = [`--defaults-file=${defaults}`, `--port=${port}`, "--console"];
  const child = spawn(mysqld, args, {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });
  child.unref();

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (await listening()) {
      console.log(`[db] MySQL/MariaDB listo en ${host}:${port} (PID ${child.pid}).`);
      return;
    }
    await sleep(500);
  }

  console.error(`[db] mysqld se lanzó (PID ${child.pid}) pero el puerto ${port} no respondió a tiempo.`);
  console.error("[db] Revisa C:\\xampp\\mysql\\data\\mysql_error.log o inicia MySQL desde el panel de XAMPP.");
  process.exit(1);
})().catch((err) => {
  console.error("[db] Error al iniciar MySQL/MariaDB:", err.message);
  process.exit(1);
});
