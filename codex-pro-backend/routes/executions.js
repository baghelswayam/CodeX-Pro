const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const JUDGE0_URL = process.env.JUDGE0_URL || "https://ce.judge0.com";

// LANGUAGE IDs
const languages = {
    cpp: 54,
    python: 71
};

// RUN CODE
router.post("/run", authMiddleware, async (req, res) => {
    try {
        const { project_id, language, code, stdin = "" } = req.body;

        if (!project_id || !language || !code) {
            return res.status(400).json({
                success: false,
                message: "Project ID, language and code are required"
            });
        }

        if (!languages[language]) {
            return res.status(400).json({
                success: false,
                message: "Only C++ and Python are supported"
            });
        }

        // Check project ownership
        const project = await pool.query(
            "SELECT id FROM projects WHERE id = $1 AND user_id = $2",
            [project_id, req.user.id]
        );

        if (project.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        // Submit code to Judge0
        const submissionResponse = await fetch(
            `${JUDGE0_URL}/submissions?base64_encoded=false&wait=false`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    source_code: code,
                    language_id: languages[language],
                    stdin: stdin,
                    cpu_time_limit: 2,
                    wall_time_limit: 5,
                    memory_limit: 128000
                })
            }
        );

        if (!submissionResponse.ok) {
            throw new Error("Judge0 submission failed");
        }

        const submission = await submissionResponse.json();

        if (!submission.token) {
            throw new Error("Execution token not received");
        }

        // Wait for execution result
        let result;
        let attempts = 0;

        while (attempts < 15) {
            await new Promise(resolve => setTimeout(resolve, 1000));

            const response = await fetch(
                `${JUDGE0_URL}/submissions/${submission.token}?base64_encoded=false`,
                { method: "GET" }
            );

            if (!response.ok) {
                throw new Error("Could not fetch execution result");
            }

            result = await response.json();

            if (result.status && result.status.id >= 3) {
                break;
            }

            attempts++;
        }

        if (!result || !result.status || result.status.id < 3) {
            return res.status(504).json({
                success: false,
                message: "Execution timed out"
            });
        }

        const output = result.stdout || "";
        const error = result.stderr || result.compile_output || "";
        const status = result.status.description;
        const executionTime = Math.round(
            Number(result.time || 0) * 1000
        );

        // Save execution in database
        const saved = await pool.query(
            `INSERT INTO executions
            (user_id, project_id, language, code, output, error, status, execution_time_ms)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id, status, execution_time_ms`,
            [
                req.user.id,
                project_id,
                language,
                code,
                output,
                error,
                status,
                executionTime
            ]
        );

        res.json({
            success: true,
            message: "Execution completed",
            execution: saved.rows[0],
            output,
            error,
            status
        });

    } catch (error) {
        console.error("Execution Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Code execution failed"
        });
    }
});
// GET ALL EXECUTION HISTORY
router.get("/history", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                project_id,
                language,
                code,
                output,
                error,
                status,
                execution_time_ms,
                created_at
             FROM executions
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            total: result.rows.length,
            history: result.rows
        });

    } catch (error) {
        console.error("History Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not fetch execution history"
        });
    }
});

module.exports = router;