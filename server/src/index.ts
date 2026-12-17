import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { config } from "./config";
import { checkDatabaseConnection } from "./db";
import { auth } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/error";
import authRoutes from "./routes/auth";
import dashboardRoutes from "./routes/dashboard";
import salasRoutes from "./routes/salas";
import ventasRoutes from "./routes/ventas";
import cocinaRoutes from "./routes/cocina";
import productosRoutes from "./routes/productos";
import clientesRoutes from "./routes/clientes";
import cajaRoutes from "./routes/caja";
import reservasRoutes from "./routes/reservas";
import usuariosRoutes from "./routes/usuarios";
import reportesRoutes from "./routes/reportes";
import empresaRoutes from "./routes/empresa";

const app = express();

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (_req, res) => {
  try {
    await checkDatabaseConnection();
    res.json({
      ok: true,
      servicio: "sirebar-web",
      baseDatos: "conectada",
      fecha: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[db] Falló la comprobación de salud:", error);
    res.status(503).json({
      ok: false,
      servicio: "sirebar-web",
      baseDatos: "desconectada",
      fecha: new Date().toISOString(),
    });
  }
});

app.use("/api/auth", authRoutes);

// A partir de aquí todas las rutas requieren sesión.
app.use("/api", auth);

app.use("/api/dashboard", dashboardRoutes);
app.use("/api/salas", salasRoutes);
app.use("/api/ventas", ventasRoutes);
app.use("/api/cocina", cocinaRoutes);
app.use("/api/productos", productosRoutes);
app.use("/api/clientes", clientesRoutes);
app.use("/api/caja", cajaRoutes);
app.use("/api/reservas", reservasRoutes);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/reportes", reportesRoutes);
app.use("/api/empresa", empresaRoutes);

app.use("/api", notFound);

// En producción se sirve el frontend compilado (client/dist).
const clientDist = path.resolve(__dirname, "../../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use(errorHandler);

async function startServer() {
  await checkDatabaseConnection();
  app.listen(config.port, () => {
    console.log(`\n  Sirebar Web API escuchando en http://localhost:${config.port}`);
    console.log(`  Base de datos conectada: ${config.db.host}:${config.db.port}/${config.db.database}\n`);
  });
}

startServer().catch((error: unknown) => {
  console.error("[db] No se pudo conectar a MySQL/MariaDB. Revisa DB_HOST, DB_PORT, DB_USER, DB_PASSWORD y DB_NAME.", error);
  process.exitCode = 1;
});
