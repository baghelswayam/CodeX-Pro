const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// CREATE PROJECT
router.post("/", authMiddleware, async (req, res) => {
    try {
        const projectName =
            typeof req.body.project_name === "string"
                ? req.body.project_name.trim()
                : "";

        const description =
            typeof req.body.description === "string"
                ? req.body.description.trim()
                : "";

        if (!projectName) {
            return res.status(400).json({
                success: false,
                message: "Project name is required"
            });
        }

        if (projectName.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Project name must be 150 characters or fewer"
            });
        }

        const result = await pool.query(
            `INSERT INTO projects (user_id, project_name, description)
             VALUES ($1, $2, $3)
             RETURNING id, user_id, project_name, description, created_at, updated_at`,
            [req.user.id, projectName, description || null]
        );

        return res.status(201).json({
            success: true,
            message: "Project created successfully",
            project: result.rows[0]
        });

    } catch (error) {
        console.error("Create Project Error:", {
            message: error.message,
            code: error.code,
            detail: error.detail
        });

        return res.status(500).json({
            success: false,
            message: "Could not create project. Check backend logs."
        });
    }
});

// GET ALL PROJECTS
router.get("/", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, user_id, project_name, description, created_at, updated_at
             FROM projects
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        return res.json({
            success: true,
            projects: result.rows
        });

    } catch (error) {
        console.error("Fetch Projects Error:", {
            message: error.message,
            code: error.code,
            detail: error.detail
        });

        return res.status(500).json({
            success: false,
            message: "Could not fetch projects. Check backend logs."
        });
    }
});

// UPDATE PROJECT
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const projectName =
            typeof req.body.project_name === "string"
                ? req.body.project_name.trim()
                : "";

        const description =
            typeof req.body.description === "string"
                ? req.body.description.trim()
                : "";

        if (!projectName) {
            return res.status(400).json({
                success: false,
                message: "Project name is required"
            });
        }

        if (projectName.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Project name must be 150 characters or fewer"
            });
        }

        const result = await pool.query(
            `UPDATE projects
             SET project_name = $1,
                 description = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3 AND user_id = $4
             RETURNING id, user_id, project_name, description, created_at, updated_at`,
            [projectName, description || null, req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        return res.json({
            success: true,
            message: "Project updated successfully",
            project: result.rows[0]
        });

    } catch (error) {
        console.error("Update Project Error:", {
            message: error.message,
            code: error.code,
            detail: error.detail
        });

        return res.status(500).json({
            success: false,
            message: "Could not update project. Check backend logs."
        });
    }
});

// DELETE PROJECT
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM projects
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        return res.json({
            success: true,
            message: "Project deleted successfully"
        });

    } catch (error) {
        console.error("Delete Project Error:", {
            message: error.message,
            code: error.code,
            detail: error.detail
        });

        return res.status(500).json({
            success: false,
            message: "Could not delete project. Check backend logs."
        });
    }
});

module.exports = router;
