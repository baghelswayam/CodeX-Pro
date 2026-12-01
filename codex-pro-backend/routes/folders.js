const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// CREATE FOLDER
router.post("/project/:projectId", authMiddleware, async (req, res) => {
    try {
        const { folder_name, parent_id } = req.body;
        const projectId = req.params.projectId;

        if (!folder_name || !folder_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Folder name is required"
            });
        }

        // Check project ownership
        const project = await pool.query(
            "SELECT id FROM projects WHERE id = $1 AND user_id = $2",
            [projectId, req.user.id]
        );

        if (project.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        // Validate parent folder
        if (parent_id !== undefined && parent_id !== null) {
            const parent = await pool.query(
                `SELECT id FROM folders
                 WHERE id = $1 AND project_id = $2`,
                [parent_id, projectId]
            );

            if (parent.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Parent folder not found"
                });
            }
        }

        const result = await pool.query(
            `INSERT INTO folders
             (project_id, parent_id, folder_name)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [projectId, parent_id ?? null, folder_name.trim()]
        );

        res.status(201).json({
            success: true,
            message: "Folder created successfully",
            folder: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// GET PROJECT FOLDERS
router.get("/project/:projectId", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT f.*
             FROM folders f
             JOIN projects p ON f.project_id = p.id
             WHERE p.id = $1 AND p.user_id = $2
             ORDER BY f.created_at ASC`,
            [req.params.projectId, req.user.id]
        );

        res.json({
            success: true,
            folders: result.rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// RENAME FOLDER
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const { folder_name } = req.body;

        if (!folder_name || !folder_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Folder name is required"
            });
        }

        const result = await pool.query(
            `UPDATE folders f
             SET folder_name = $1
             FROM projects p
             WHERE f.project_id = p.id
               AND f.id = $2
               AND p.user_id = $3
             RETURNING f.*`,
            [folder_name.trim(), req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Folder not found"
            });
        }

        res.json({
            success: true,
            message: "Folder renamed successfully",
            folder: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// DELETE FOLDER
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM folders f
             USING projects p
             WHERE f.project_id = p.id
               AND f.id = $1
               AND p.user_id = $2
             RETURNING f.id`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Folder not found"
            });
        }

        res.json({
            success: true,
            message: "Folder deleted successfully"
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