const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// CREATE PROJECT
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { project_name, description } = req.body;

        if (!project_name) {
            return res.status(400).json({
                success: false,
                message: "Project name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO projects (user_id, project_name, description)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [req.user.id, project_name, description || null]
        );

        res.status(201).json({
            success: true,
            message: "Project created successfully",
            project: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// GET ALL PROJECTS
router.get("/", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM projects WHERE user_id = $1 ORDER BY created_at DESC",
            [req.user.id]
        );

        res.json({
            success: true,
            projects: result.rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// UPDATE PROJECT
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const { project_name, description } = req.body;

        const result = await pool.query(
            `UPDATE projects
             SET project_name = $1, description = $2
             WHERE id = $3 AND user_id = $4
             RETURNING *`,
            [project_name, description || null, req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        res.json({
            success: true,
            message: "Project updated successfully",
            project: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// DELETE PROJECT
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            "DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id",
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        res.json({
            success: true,
            message: "Project deleted successfully"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

module.exports = router;    