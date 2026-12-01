const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// CREATE FILE
router.post("/project/:projectId", authMiddleware, async (req, res) => {
    try {
        const { file_name, file_content, folder_id } = req.body;
        const projectId = req.params.projectId;

        if (!file_name || !file_name.trim()) {
            return res.status(400).json({
                success: false,
                message: "File name is required"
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

        // Validate folder
        if (folder_id !== undefined && folder_id !== null) {
            const folder = await pool.query(
                `SELECT id FROM folders
                 WHERE id = $1 AND project_id = $2`,
                [folder_id, projectId]
            );

            if (folder.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Folder not found"
                });
            }
        }

        const result = await pool.query(
            `INSERT INTO files
             (project_id, folder_id, file_name, file_path, file_content)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                projectId,
                folder_id ?? null,
                file_name.trim(),
                file_name.trim(),
                file_content || ""
            ]
        );

        res.status(201).json({
            success: true,
            message: "File created successfully",
            file: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// GET PROJECT FILES
router.get("/project/:projectId", authMiddleware, async (req, res) => {
    try {
        const { projectId } = req.params;
        const { folder_id } = req.query;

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

        const result = await pool.query(
            `SELECT *
             FROM files
             WHERE project_id = $1
             AND folder_id IS NOT DISTINCT FROM $2
             ORDER BY created_at DESC`,
            [projectId, folder_id || null]
        );

        res.json({
            success: true,
            files: result.rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// UPDATE FILE
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const { file_name, file_content } = req.body;

        const result = await pool.query(
            `UPDATE files f
             SET file_name = COALESCE($1, f.file_name),
                 file_path = COALESCE($1, f.file_path),
                 file_content = COALESCE($2, f.file_content)
             FROM projects p
             WHERE f.project_id = p.id
               AND f.id = $3
               AND p.user_id = $4
             RETURNING f.*`,
            [file_name || null, file_content ?? null, req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "File not found"
            });
        }

        res.json({
            success: true,
            message: "File updated successfully",
            file: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// DELETE FILE
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM files f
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
                message: "File not found"
            });
        }

        res.json({
            success: true,
            message: "File deleted successfully"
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