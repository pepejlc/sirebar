import mysql, { PoolConnection, RowDataPacket } from "mysql2/promise";
import { config } from "./config";

export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: "utf8mb4",
  dateStrings: true,
  decimalNumbers: true,
});

export async function checkDatabaseConnection(): Promise<void> {
  await pool.query("SELECT 1");
}

export type Db = typeof pool | PoolConnection;

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export type Row = RowDataPacket & Record<string, unknown>;
