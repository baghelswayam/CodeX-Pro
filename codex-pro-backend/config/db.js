require("dotenv").config();

const { Pool } = require("pg");

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
});

pool.query("SELECT NOW()")
    .then(() => {
        console.log("CodeX Pro Database Connected Successfully!");
    })
    .catch((error) => {
        console.error("Database Connection Failed:", error.message);
    });

module.exports = pool;