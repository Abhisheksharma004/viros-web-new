import mysql from "mysql2/promise";

declare global {
    // eslint-disable-next-line no-var
    var __virosMysqlPool: mysql.Pool | undefined;
}

function createPool() {
    return mysql.createPool({
        host: process.env.DB_HOST || "localhost",
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : "",
        database: process.env.DB_NAME || "viros_website",
        port: parseInt(process.env.DB_PORT || "3306", 10),
        waitForConnections: true,
        connectionLimit: Number.parseInt(process.env.DB_CONNECTION_LIMIT || "10", 10),
        maxIdle: 5,
        idleTimeout: 60_000,
        queueLimit: 0,
        connectTimeout: 10_000,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10_000,
        /** Keep DATE columns as YYYY-MM-DD strings (avoids UTC day shift from JS Date). */
        dateStrings: ["DATE"],
    });
}

const pool = global.__virosMysqlPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
    global.__virosMysqlPool = pool;
}

pool.setMaxListeners(50);

pool.on("connection", (connection) => {
    connection.setMaxListeners(50);
    connection.on("error", (err) => {
        if (err.code !== 'PROTOCOL_CONNECTION_LOST') {
            console.error("Database connection error:", err);
        }
    });
});

export default pool;
