import { useState, useEffect } from "react";
import "./App.css";
import Editor from "@monaco-editor/react";

const API = "https://codex-pro-backend.onrender.com";

function App() {
  const [token, setToken] = useState(localStorage.getItem("codex_token") || "");
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("codex_user") || "null")
  );

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [language, setLanguage] = useState("cpp");
  const [code, setCode] = useState(`#include <iostream>
using namespace std;

int main() {
    cout << "Hello CodeX Pro!";
    return 0;
}`);

  const [output, setOutput] = useState("Your output will appear here...");
  const [stdin, setStdin] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
const [historyLoading, setHistoryLoading] = useState(false);
const [historyError, setHistoryError] = useState("");

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
const [files, setFiles] = useState([]);
const [dirtyFiles, setDirtyFiles] = useState({});
// FOLDER STATES
const [folders, setFolders] = useState([]);
const [expandedFolders, setExpandedFolders] = useState([]);
const [selectedFolderId, setSelectedFolderId] = useState(null);
const [selectedFile, setSelectedFile] = useState(null);
const [openFiles, setOpenFiles] = useState([]);
const [activeFileId, setActiveFileId] = useState(null);
const [fileName, setFileName] = useState("");
  const [projectMessage, setProjectMessage] = useState("");

  const [activePage, setActivePage] = useState("editor");

  // LOGIN / REGISTER
  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMessage("");

    try {
      const endpoint = isRegister
        ? "/api/auth/register"
        : "/api/auth/login";

      const body = isRegister
        ? { name, email, password }
        : { email, password };

      const response = await fetch(API + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      if (isRegister) {
        setAuthMessage("Registration successful! Now login.");
        setIsRegister(false);
        setPassword("");
      } else {
        localStorage.setItem("codex_token", data.token);
        localStorage.setItem("codex_user", JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
      }
    } catch (error) {
      setAuthMessage(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("codex_token");
    localStorage.removeItem("codex_user");
    setToken("");
    setUser(null);
    setProjects([]);
    setSelectedProjectId("");
    setOutput("Please login to continue.");
  };

  // FETCH PROJECTS
  const fetchProjects = async () => {
    try {
      const response = await fetch(`${API}/api/projects`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch projects");
      }

      const projectList = Array.isArray(data)
        ? data
        : data.projects || [];

      setProjects(projectList);

      if (projectList.length > 0) {
        setSelectedProjectId((previousId) => {
          const stillExists = projectList.some(
            (project) => String(project.id) === String(previousId)
          );

          return stillExists
            ? previousId
            : String(projectList[0].id);
        });
      } else {
        setSelectedProjectId("");
      }
    } catch (error) {
      console.error("Projects Error:", error.message);
      setProjectMessage(error.message);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProjects();
    }
  }, [token]);

  // CREATE PROJECT
  const createProject = async (e) => {
    e.preventDefault();
    setProjectMessage("");

    if (!projectName.trim()) {
      setProjectMessage("Please enter a project name.");
      return;
    }

    try {
      const response = await fetch(`${API}/api/projects`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          project_name: projectName,
          description: projectDescription,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Project creation failed");
      }

      const createdProject = data.project || data;

      setProjectName("");
      setProjectDescription("");
      setProjectMessage("Project created successfully!");

      await fetchProjects();

      if (createdProject.id) {
        setSelectedProjectId(String(createdProject.id));
      }
    } catch (error) {
      setProjectMessage(error.message);
    }
  };
  // FETCH EXECUTION HISTORY
const fetchHistory = async () => {
  setHistoryLoading(true);
  setHistoryError("");

  try {
    const response = await fetch(
      `${API}/api/executions/history`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to load history");
    }

    const records = Array.isArray(data)
      ? data
      : data.executions || data.history || [];

    setHistory(records);
  } catch (error) {
    setHistoryError(error.message);
  } finally {
    setHistoryLoading(false);
  }
};
// FETCH PROJECT FILES
const fetchFiles = async (projectId, folderId = null) => {
  if (!projectId) {
    setFiles([]);
    return;
  }

  try {
    const response = await fetch(
      `${API}/api/files/project/${projectId}?folder_id=${folderId ?? ""}`,  
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch files");
    }

    setFiles(data.files || []);
  } catch (error) {
    console.error("Fetch Files Error:", error.message);
  }
};
// FETCH PROJECT FOLDERS
const fetchFolders = async (projectId) => {
  if (!projectId) {
    setFolders([]);
    return;
  }

  try {
    const response = await fetch(
      `${API}/api/folders/project/${projectId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch folders");
    }

    setFolders(data.folders || []);

  } catch (error) {
    console.error("Fetch Folders Error:", error.message);
  }
};
// CREATE NEW FOLDER
const createFolder = async () => {
  if (!selectedProjectId) {
    alert("Please select a project first.");
    return;
  }

  const folderName = prompt("Enter folder name:");

  if (!folderName || !folderName.trim()) {
    return;
  }

  try {
    const response = await fetch(
      `${API}/api/folders/project/${selectedProjectId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          folder_name: folderName.trim(),
          parent_id: selectedFolderId ?? null,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Folder creation failed");
    }

    await fetchFolders(selectedProjectId);

    alert("Folder created successfully!");
  } catch (error) {
    console.error("Create Folder Error:", error);
    alert(error.message);
  }
};
// RENDER NESTED FOLDERS
const renderFolders = (parentId = null, level = 0) => {
  const childFolders = folders.filter(
    (folder) =>
      String(folder.parent_id ?? "") === String(parentId ?? "")
  );

  return childFolders.map((folder) => {
    const isExpanded = expandedFolders.some(
      (id) => String(id) === String(folder.id)
    );

    const isSelected =
      String(selectedFolderId) === String(folder.id);

    return (
      <div key={folder.id}>
        <div
          onClick={() => {
            setSelectedFolderId(folder.id);

            setExpandedFolders((prev) =>
              isExpanded
                ? prev.filter(
                    (id) => String(id) !== String(folder.id)
                  )
                : [...prev, folder.id]
            );

            fetchFiles(selectedProjectId, folder.id);
          }}
          style={{
            padding: "10px",
            marginBottom: "5px",
            marginLeft: `${level * 20}px`,
            background: isSelected ? "#245078" : "#1c2b40",
            borderRadius: "6px",
            color: "white",
            cursor: "pointer",
          }}
        >
          <span>
  {isExpanded ? "📂" : "📁"} {folder.folder_name}
</span>
<button
  type="button"
  onClick={(e) => {
    e.stopPropagation();
    renameFolder(folder.id);
  }}
  style={{
    marginLeft: "8px",
    cursor: "pointer",
    background: "#f59e0b",
    color: "white",
    border: "none",
    borderRadius: "4px",
    padding: "4px 8px"
  }}
>
  ✏️
</button>

<button
  type="button"
  onClick={(e) => {
    e.stopPropagation();
    deleteFolder(folder.id);
  }}
  style={{
    marginLeft: "12px",
    cursor: "pointer",
    background: "#dc3545",
    color: "white",
    border: "none",
    borderRadius: "4px",
    padding: "4px 8px"
  }}
>
  🗑️
</button>
        </div>

        {isExpanded && renderFolders(folder.id, level + 1)}
      </div>
    );
  });
};
// DELETE FOLDER
const deleteFolder = async (folderId) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this folder?"
  );

  if (!confirmDelete) return;

  try {
    const response = await fetch(
      `${API}/api/folders/${folderId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Folder deletion failed");
    }

    await fetchFolders(selectedProjectId);

    setExpandedFolders((prev) =>
      prev.filter((id) => String(id) !== String(folderId))
    );

    if (String(selectedFolderId) === String(folderId)) {
      setSelectedFolderId(null);
      await fetchFiles(selectedProjectId, null);
    }

    alert("Folder deleted successfully!");
  } catch (error) {
    console.error("Delete Folder Error:", error);
    alert(error.message);
  }
};
// RENAME FOLDER
const renameFolder = async (folderId) => {
  const newName = prompt("Enter new folder name:");

  if (!newName || !newName.trim()) return;

  try {
    const response = await fetch(
      `${API}/api/folders/${folderId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          folder_name: newName.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Folder rename failed");
    }

    await fetchFolders(selectedProjectId);

    alert("Folder renamed successfully!");
  } catch (error) {
    console.error("Rename Folder Error:", error);
    alert(error.message);
  }
};
// CREATE NEW FILE
const createFile = async () => {
  if (!selectedProjectId) {
    alert("Please select a project first.");
    return;
  }

  const trimmedName = fileName.trim();

  if (!trimmedName) {
    alert("Please enter a file name.");
    return;
  }

  try {
    const response = await fetch(
      `${API}/api/files/project/${selectedProjectId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          file_name: trimmedName,
          file_content: "",
          folder_id: selectedFolderId ?? null,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "File creation failed");
    }

    const newFile = data.file;

    if (!newFile?.id) {
      throw new Error("Server did not return the created file.");
    }

    await fetchFiles(selectedProjectId, selectedFolderId);

    // Update editor tabs
    setOpenFiles((prev) => [
      ...prev.filter(
        (file) => String(file.id) !== String(newFile.id)
      ),
      newFile,
    ]);

    // Open newly created file
    setSelectedFile(newFile);
    setActiveFileId(String(newFile.id));
    setFileName(newFile.file_name);
    setCode(newFile.file_content || "");

    // Clear previous unsaved state
    setDirtyFiles((prev) => {
      const updated = { ...prev };
      delete updated[String(newFile.id)];
      return updated;
    });

    setFileName("");

    alert("File created successfully!");
  } catch (error) {
    alert(error.message);
  }
};
// SAVE / UPDATE FILE
const saveFile = async (showAlert = true) => {
  if (!selectedFile?.id) {
    alert("Please create or open a file first.");
    return;
  }

  try {
    const response = await fetch(
      `${API}/api/files/${selectedFile.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          file_name: selectedFile.file_name,
          file_content: code,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "File save failed");
    }

    setSelectedFile(data.file);
    setDirtyFiles((prev) => {
  const updated = { ...prev };
  delete updated[String(data.file.id)];
  return updated;
}); 
    await fetchFiles(selectedProjectId);

   if (showAlert) {
  alert("File saved successfully!");
}
  } catch (error) {
    alert(error.message);
  }
};
// AUTO SAVE SYSTEM
useEffect(() => {
  if (!selectedFile) return;

  const fileId = String(selectedFile.id);

  if (!dirtyFiles[fileId]) return;

  const autoSaveTimer = setTimeout(() => {
    saveFile(false);
  }, 2000);

  return () => {
    clearTimeout(autoSaveTimer);
  };
}, [code, selectedFile, dirtyFiles]);
useEffect(() => {
  const handleSaveShortcut = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();

      if (selectedFile) {
        saveFile();
      }
    }
  };

  window.addEventListener("keydown", handleSaveShortcut);

  return () => {
    window.removeEventListener("keydown", handleSaveShortcut);
  };
}, [selectedFile, saveFile]);
// OPEN EXISTING FILE
const openFile = (file) => {
    setOpenFiles((prev) => {
        const alreadyOpen = prev.some(
            (item) => String(item.id) === String(file.id)
        );

        return alreadyOpen ? prev : [...prev, file];
    });

    setActiveFileId(String(file.id));
    setSelectedFile(file);
    setFileName(file.file_name);
    setCode(file.file_content || "");
}; 
// SWITCH BETWEEN OPEN TABS
const switchTab = (file) => {
    setActiveFileId(String(file.id));
    setSelectedFile(file);
    setFileName(file.file_name);
    setCode(file.file_content || "");
};
const closeTab = (fileId) => {
  const fileIdString = String(fileId);

if (dirtyFiles[fileIdString]) {
  const confirmClose = window.confirm(
    "You have unsaved changes. Are you sure you want to close this file?"
  );

  if (!confirmClose) {
    return;
  }
}
    const remainingFiles = openFiles.filter(
        (file) => String(file.id) !== String(fileId)
    );

    setOpenFiles(remainingFiles);

    if (String(activeFileId) === String(fileId)) {
        const nextFile = remainingFiles[remainingFiles.length - 1];

        if (nextFile) {
            switchTab(nextFile);
        } else {
            setActiveFileId(null);
            setSelectedFile(null);
            setFileName("");
            setCode("");
        }
    }
};
// RENAME FILE
const renameFile = async (file) => {
  const newName = window.prompt(
    "Enter new file name:",
    file.file_name
  );

  if (newName === null) return;

  const trimmedName = newName.trim();

  if (!trimmedName) {
    alert("File name cannot be empty!");
    return;
  }

  if (trimmedName === file.file_name) return;

  try {
    const response = await fetch(
      `${API}/api/files/${file.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          file_name: trimmedName,
          file_content: file.file_content || "",
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Rename failed");
    }

    setFiles((prev) =>
      prev.map((item) =>
        String(item.id) === String(file.id)
          ? data.file
          : item
      )
    );

    setOpenFiles((prev) =>
      prev.map((item) =>
        String(item.id) === String(file.id)
          ? data.file
          : item
      )
    );

    if (String(selectedFile?.id) === String(file.id)) {
      setSelectedFile(data.file);
      setFileName(trimmedName);
    }

    alert("File renamed successfully!");
  } catch (error) {
    alert(error.message);
  }
};
// DELETE FILE
const deleteFile = async (fileId) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this file?"
  );

  if (!confirmDelete) return;

  try {
    const response = await fetch(
      `${API}/api/files/${fileId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "File deletion failed");
    }

    if (String(selectedFile?.id) === String(fileId)) {
      setSelectedFile(null);
      setCode("");
      setFileName("");
    }

    await fetchFiles(selectedProjectId);

    alert("File deleted successfully!");
  } catch (error) {
    alert(error.message);
  }
};
  // RUN CODE
  const runCode = async () => {
    if (!token) {
      setOutput("Please login first.");
      return;
    }

    if (!selectedProjectId) {
      setOutput("Please create or select a project first.");
      setActivePage("projects");
      return;
    }

    setLoading(true);
    setOutput("Running your code...");

    try {
      const response = await fetch(`${API}/api/executions/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
    project_id: Number(selectedProjectId),
    language,
    code,
    stdin
}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Execution failed");
      }

      setOutput(data.output || data.error || "Execution completed.");
    } catch (error) {
      setOutput("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // LOGIN SCREEN
  if (!token) {
    return (
      <div style={styles.authPage}>
        <form onSubmit={handleAuth} style={styles.authCard}>
          <h1 style={styles.logo}>
            CodeX <span style={{ color: "#22b8ff" }}>Pro</span>
          </h1>

          <h2>{isRegister ? "Create Account" : "Welcome Back"}</h2>

          <p style={{ color: "#9ca3af" }}>
            {isRegister
              ? "Create your CodeX Pro account."
              : "Login to your coding workspace."}
          </p>

          {isRegister && (
            <input
              style={styles.input}
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <input
            style={styles.input}
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            style={styles.input}
            type="password"
            placeholder="Password (minimum 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <button
            type="submit"
            disabled={authLoading}
            style={styles.authButton}
          >
            {authLoading
              ? "Please wait..."
              : isRegister
              ? "Create Account"
              : "Login"}
          </button>

          {authMessage && (
            <p style={{ color: "#22b8ff", marginTop: 15 }}>
              {authMessage}
            </p>
          )}

          <p style={{ marginTop: 25, color: "#aaa" }}>
            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setAuthMessage("");
              }}
              style={styles.switchButton}
            >
              {isRegister ? "Login" : "Register"}
            </button>
          </p>
        </form>
      </div>
    );
  }

  // MAIN DASHBOARD
  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">
          CodeX <span>Pro</span>
        </h2>

        <p className="menu-title">WORKSPACE</p>

        <button
          className={`menu-item ${activePage === "dashboard" ? "active" : ""}`}
          onClick={() => setActivePage("dashboard")}
        >
          Dashboard
        </button>

        <button
          className={`menu-item ${activePage === "editor" ? "active" : ""}`}
          onClick={() => setActivePage("editor")}
        >
          Code Editor
        </button>

        <button
          className={`menu-item ${activePage === "projects" ? "active" : ""}`}
          onClick={() => {
            setActivePage("projects");
            fetchProjects();
          }}
        >
          My Projects
        </button>

        <button
  className={`menu-item ${activePage === "history" ? "active" : ""}`}
  onClick={() => {
    setActivePage("history");
    fetchHistory();
  }}
>
  Execution History
</button>

        <button
          className={`menu-item ${activePage === "settings" ? "active" : ""}`}
          onClick={() => setActivePage("settings")}
        >
          Settings
        </button>

        <div className="sidebar-bottom">
          <div className="user-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div>
            <strong>{user?.name || "Developer"}</strong>
            <small>{user?.email || "CodeX Pro User"}</small>
            <button onClick={logout} style={styles.logoutButton}>
              Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        {activePage === "editor" && (
          <>
            <header className="topbar">
              <div>
                <h2>Code Editor</h2>
                <p>Write, execute and test your programs.</p>
              </div>
              <div className="status">● System Online</div>
            </header>

            <section className="editor-panel">
              <div className="editor-toolbar">
                <select
                  value={selectedProjectId}

onChange={(e) => {
    const projectId = e.target.value;

    setSelectedProjectId(projectId);

    setSelectedProject(
        projects.find(
            (project) => String(project.id) === String(projectId)
        ) || null
    );

    // Reset previous project data
    setSelectedFile(null);
    setSelectedFolderId(null);
    setExpandedFolders([]);
    setOpenFiles([]);
    setActiveFileId(null);
    setDirtyFiles({});
    setCode("");
    setFileName("");

    // Load selected project data
    fetchFiles(projectId);
    fetchFolders(projectId);
}}
                >
                  {projects.length === 0 && (
                    <option value="">No projects available</option>
                  )}

                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.project_name}
                    </option>
                  ))}
                </select>

                <select
                  value={language}
                  onChange={(e) => {
                    const selected = e.target.value;
                    setLanguage(selected);

                    setCode(
                      selected === "cpp"
                        ? `#include <iostream>
using namespace std;

int main() {
    cout << "Hello CodeX Pro!";
    return 0;
}`
                        : 'print("Hello CodeX Pro!")'
                    );
                  }}
                >
                  <option value="cpp">C++</option>
                  <option value="python">Python</option>
                </select>

                <button onClick={runCode} disabled={loading}>
                  {loading ? "Running..." : "▶ Run Code"}
                </button>
              </div>
{/* FILE MANAGER */}
<div style={{
  padding: "15px",
  background: "#111b2d",
  borderBottom: "1px solid #26364f"
}}>

  <h3>📁 File Explorer</h3>

  <div style={{
    display: "flex",
    gap: "10px",
    marginBottom: "15px"
  }}>
    <input
      type="text"
      placeholder="Enter file name (example: main.cpp)"
      value={fileName}
      onChange={(e) => setFileName(e.target.value)}
    />

    <button onClick={createFile}>
      + New File
    </button>
   
    <button
  type="button"
  onClick={createFolder}
>
  📁 New Folder
</button>

  </div>
{/* SHOW FOLDERS */}
<div>
  <div
    onClick={() => {
      setSelectedFolderId(null);
      setExpandedFolders([]);
      fetchFiles(selectedProjectId, null);
    }}
    style={{
      padding: "10px",
      marginBottom: "5px",
      background: "#1c2b40",
      color: "white",
      cursor: "pointer",
      borderRadius: "6px",
    }}
  >
    🏠 Root Folder
  </div>

  {renderFolders(null)}
</div>

  <div>
    {files.map((file) => (
      <div
        key={file.id}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "8px",
          marginBottom: "5px",
          background: "#080e1c",
          borderRadius: "6px"
        }}
      >
        <button onClick={() => openFile(file)}>
          📄 {file.file_name}
        </button>
<button
  type="button"
  onClick={() => renameFile(file)}
>
  ✏️
</button>

        <button onClick={() => deleteFile(file.id)}>
          🗑️
        </button>
      </div>
    ))}
  </div>

  {selectedFile && (
    <p>Currently Open: {selectedFile.file_name}</p>
  )}

  <button
    onClick={saveFile}
    disabled={!selectedFile}
    style={{ marginTop: "10px" }}
  >
    💾 Save File
  </button>

</div>
              <div className="editor-area">
                <div
    style={{
        display: "flex",
        gap: "5px",
        background: "#080e1c",
        padding: "8px",
        borderBottom: "1px solid #26364f",
        overflowX: "auto"
    }}
>
{openFiles.map((file) => (
  <div
    key={file.id}
    style={{
      display: "flex",
      alignItems: "center",
      background:
        String(file.id) === String(activeFileId)
          ? "#1c2b40"
          : "#111b2d",
      border: "1px solid #26364f",
      borderBottom:
        String(file.id) === String(activeFileId)
          ? "2px solid #22b8ff"
          : "1px solid #26364f",
      borderRadius: "6px 6px 0 0",
      marginRight: "4px"
    }}
  >
    <button
      type="button"
      onClick={() => switchTab(file)}
      style={{
        padding: "10px 12px",
        background: "transparent",
        color: "#ffffff",
        border: "none",
        cursor: "pointer"
      }}
    >
      {file.file_name}
      {dirtyFiles[String(file.id)] && " ●"}
    </button>

    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        closeTab(file.id);
      }}
      style={{
        background: "transparent",
        color: "#ffffff",
        border: "none",
        cursor: "pointer",
        padding: "8px"
      }}
    >
      ×
    </button>
  </div>
))}
</div>
                <Editor
  height="500px"
  language={language === "cpp" ? "cpp" : "python"}
  theme="vs-dark"
  value={code}
  onChange={(value) => {
    const newCode = value || "";
    setDirtyFiles((prev) => ({
  ...prev,
  [String(activeFileId)]: true
}));
    setCode(newCode);

    setOpenFiles((prev) =>
        prev.map((file) =>
            String(file.id) === String(activeFileId)
                ? { ...file, file_content: newCode }
                : file
        )
    );
}}
  options={{
    fontSize: 15,
    minimap: { enabled: true },
    automaticLayout: true,
    wordWrap: "on",
    tabSize: 4,
    autoClosingBrackets: "always",
    formatOnPaste: true,
    scrollBeyondLastLine: false,
  }}
/>

              </div>
<div style={{
    padding: "15px",
    background: "#111b2d",
    borderTop: "1px solid #26364f"
}}>
    <h3 style={{ color: "#22b8ff" }}>Custom Input (stdin)</h3>

    <textarea
        value={stdin}
        onChange={(e) => setStdin(e.target.value)}
        placeholder="Enter input here..."
        rows={5}
        style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "12px",
            background: "#080e1c",
            color: "#ffffff",
            border: "1px solid #34445c",
            borderRadius: "8px",
            fontFamily: "monospace",
            fontSize: "14px",
            resize: "vertical"
        }}
    />
</div>
              <div className="output-panel">
                <h3>Output Console</h3>
                <pre>{output}</pre>
              </div>
            </section>
          </>
        )}

        {activePage === "projects" && (
          <>
            <header className="topbar">
              <div>
                <h2>My Projects</h2>
                <p>Create and manage your coding projects.</p>
              </div>
              <div className="status">● System Online</div>
            </header>

            <section className="editor-panel" style={{ padding: 25 }}>
              <h3>Create New Project</h3>

              <form onSubmit={createProject} style={styles.projectForm}>
                <input
                  style={styles.input}
                  type="text"
                  placeholder="Project Name"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  required
                />

                <textarea
                  style={styles.input}
                  placeholder="Project Description"
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  rows="3"
                />

                <button type="submit" style={styles.authButton}>
                  + Create Project
                </button>
              </form>

              {projectMessage && <p>{projectMessage}</p>}

              <h3 style={{ marginTop: 30 }}>Your Projects</h3>

              {projects.length === 0 ? (
                <p>No projects found. Create your first project.</p>
              ) : (
                projects.map((project) => (
                  <div key={project.id} style={styles.projectCard}>
                    <h3>{project.project_name}</h3>
                    <p>{project.description || "No description"}</p>
                    <p>Project ID: {project.id}</p>

                    <button
                     onClick={() => {
    const projectId = String(project.id);

    setSelectedProjectId(projectId);
    setSelectedFile(null);
    setCode("");
    setActivePage("editor");
    setOutput("Loading project files...");
    fetchFiles(projectId);
}}
                      style={styles.authButton}
                    >
                      Open in Editor
                    </button>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        {activePage === "dashboard" && (
          <>
            <header className="topbar">
              <div>
                <h2>Dashboard</h2>
                <p>Welcome to your CodeX Pro workspace.</p>
              </div>
              <div className="status">● System Online</div>
            </header>

            <section className="editor-panel" style={{ padding: 25 }}>
              <h3>Welcome, {user?.name || "Developer"}!</h3>
              <p>Total Projects: {projects.length}</p>
              <button
                style={styles.authButton}
                onClick={() => setActivePage("editor")}
              >
                Open Code Editor
              </button>
            </section>
          </>
        )}

  {activePage === "history" && (
  <>
    <header className="topbar">
      <div>
        <h2>Execution History</h2>
        <p>Your previous code executions.</p>
      </div>

      <button onClick={fetchHistory}>Refresh History</button>
    </header>

    <section className="editor-panel" style={{ padding: 25 }}>
      <h3>Total Executions: {history.length}</h3>

      {historyLoading && <p>Loading history...</p>}

      {historyError && (
        <p style={{ color: "#ff6464" }}>{historyError}</p>
      )}

      {!historyLoading && !historyError && history.length === 0 && (
        <p>No execution history found.</p>
      )}

      {history.map((item) => (
        <div key={item.id} style={styles.projectCard}>
          <h3>{String(item.language || "Unknown").toUpperCase()}</h3>
          <p>Status: {item.status || "Completed"}</p>

          <p>
            Date: {item.created_at
              ? new Date(item.created_at).toLocaleString()
              : "Not available"}
          </p>

          <h4>Code</h4>
          <pre style={styles.historyCode}>
            {item.code || "Code not available"}
          </pre>

          <h4>Output</h4>
          <pre style={styles.historyCode}>
            {item.output || item.error || "No output"}
          </pre>

          {item.execution_time_ms != null && (
            <p>Execution Time: {item.execution_time_ms} ms</p>
          )}
        </div>
      ))}
    </section>
  </>
)}

        {activePage === "settings" && (
          <>
            <header className="topbar">
              <div>
                <h2>Settings</h2>
                <p>Account information.</p>
              </div>
            </header>
            <section className="editor-panel" style={{ padding: 25 }}>
              <p>Name: {user?.name}</p>
              <p>Email: {user?.email}</p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

const styles = {
  authPage: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#080e1c",
    color: "white",
    fontFamily: "Arial, sans-serif",
    padding: "20px",
  },

  authCard: {
    width: "100%",
    maxWidth: "420px",
    background: "#111b2d",
    padding: "35px",
    borderRadius: "18px",
    border: "1px solid #26364f",
    textAlign: "center",
  },

  logo: {
    fontSize: "30px",
    marginBottom: "25px",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "14px",
    marginTop: "16px",
    borderRadius: "8px",
    border: "1px solid #34445c",
    background: "#080e1c",
    color: "white",
    fontSize: "15px",
  },

  authButton: {
    padding: "12px 18px",
    marginTop: "12px",
    border: "none",
    borderRadius: "8px",
    background: "#18aeea",
    color: "#06101d",
    fontWeight: "bold",
    fontSize: "15px",
    cursor: "pointer",
  },

  switchButton: {
    border: "none",
    background: "transparent",
    color: "#22b8ff",
    cursor: "pointer",
    marginLeft: "7px",
    fontSize: "15px",
  },

  logoutButton: {
    display: "block",
    marginTop: "7px",
    border: "none",
    background: "transparent",
    color: "#22b8ff",
    cursor: "pointer",
  },

  projectForm: {
    maxWidth: "500px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

   projectCard: {
    padding: "18px",
    marginTop: "15px",
    border: "1px solid #26364f",
    borderRadius: "10px",
    background: "#111b2d",
  },

  historyCode: {
    background: "#080e1c",
    color: "#22b8ff",
    padding: "15px",
    borderRadius: "8px",
    overflowX: "auto",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  },
};

export default App;