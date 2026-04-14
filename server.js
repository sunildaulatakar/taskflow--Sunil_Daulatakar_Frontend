import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFile = path.join(__dirname, "db.json");

// Initialize database
const adapter = new JSONFile(dbFile);
const db = new Low(adapter, { users: [], projects: [], tasks: [] });
await db.read();

// Helper functions
const getUsers = () => db.data?.users || [];
const getProjects = () => db.data?.projects || [];
const getTasks = () => db.data?.tasks || [];

const getUserFromToken = (authHeader) => {
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token || !token.startsWith("mock-token-")) return null;
  const userId = token.replace("mock-token-", "");
  return getUsers().find((user) => user.id === userId) || null;
};

const parseJsonBody = async (req) => {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
};

const formatResponse = (res, statusCode, data) => {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
};

const server = http.createServer(async (req, res) => {
  // Enable CORS - set headers FIRST, before any response
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname.startsWith("/api/")
    ? url.pathname.replace(/^\/api/, "")
    : url.pathname;
  const method = req.method;

  console.log(`[REQUEST] ${method} ${pathname} | Full URL: ${req.url}`);

  try {
    // POST /auth/login
    if (pathname === "/auth/login" && method === "POST") {
      console.log("✓ Matched /auth/login POST route");
      const body = await parseJsonBody(req);
      const { email, password } = body;
      const fields = {};
      if (!email) fields.email = "is required";
      if (!password) fields.password = "is required";

      if (Object.keys(fields).length > 0) {
        return formatResponse(res, 400, { error: "validation failed", fields });
      }

      const user = getUsers().find((u) => u.email === email && u.password === password);
      if (!user) {
        return formatResponse(res, 404, { error: "Invalid email or password" });
      }

      const token = `mock-token-${user.id}`;
      return formatResponse(res, 200, { token, user });
    }

    // POST /auth/register
    if (pathname === "/auth/register" && method === "POST") {
      const body = await parseJsonBody(req);
      const { name, email, password } = body;
      const fields = {};
      if (!name) fields.name = "is required";
      if (!email) fields.email = "is required";
      if (!password) fields.password = "is required";

      if (Object.keys(fields).length > 0) {
        return formatResponse(res, 400, { error: "validation failed", fields });
      }

      if (getUsers().some((user) => user.email === email)) {
        return formatResponse(res, 400, { error: "Email is already registered" });
      }

      const newUser = {
        id: randomUUID(),
        name,
        email,
        password,
        created_at: new Date().toISOString(),
      };

      db.data.users = [...getUsers(), newUser];
      await db.write();

      const token = `mock-token-${newUser.id}`;
      return formatResponse(res, 201, { token, user: newUser });
    }

    // Check auth for protected routes
    const user = getUserFromToken(req.headers.authorization);

    // GET /projects
    if (pathname === "/projects" && method === "GET") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      return formatResponse(res, 200, { projects: getProjects() });
    }

    // POST /projects
    if (pathname === "/projects" && method === "POST") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const body = await parseJsonBody(req);
      const { name, description } = body;

      if (!name) {
        return formatResponse(res, 400, { error: "validation failed", fields: { name: "is required" } });
      }

      const newProject = {
        id: randomUUID(),
        name,
        description: description || "",
        owner_id: user.id,
        created_at: new Date().toISOString(),
      };

      db.data.projects = [...getProjects(), newProject];
      await db.write();
      return formatResponse(res, 201, newProject);
    }

    // GET /projects/:id
    const projectIdMatch = pathname.match(/^\/projects\/([^/]+)$/);
    if (projectIdMatch && method === "GET") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const projectId = projectIdMatch[1];
      const project = getProjects().find((p) => p.id === projectId);
      if (!project) return formatResponse(res, 404, { error: "not found" });

      const tasks = getTasks().filter((t) => t.project_id === projectId);
      return formatResponse(res, 200, { ...project, tasks });
    }

    // PATCH /projects/:id
    if (projectIdMatch && method === "PATCH") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const projectId = projectIdMatch[1];
      const body = await parseJsonBody(req);
      const project = getProjects().find((p) => p.id === projectId);
      if (!project) return formatResponse(res, 404, { error: "not found" });

      const updatedProject = { ...project, ...body };
      db.data.projects = getProjects().map((p) =>
        p.id === projectId ? updatedProject : p
      );
      await db.write();
      return formatResponse(res, 200, updatedProject);
    }

    // DELETE /projects/:id
    if (projectIdMatch && method === "DELETE") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const projectId = projectIdMatch[1];
      const project = getProjects().find((p) => p.id === projectId);
      if (!project) return formatResponse(res, 404, { error: "not found" });

      db.data.projects = getProjects().filter((p) => p.id !== projectId);
      db.data.tasks = getTasks().filter((t) => t.project_id !== projectId);
      await db.write();
      res.writeHead(204);
      return res.end();
    }

    // GET /projects/:id/tasks
    const tasksMatch = pathname.match(/^\/projects\/([^/]+)\/tasks$/);
    if (tasksMatch && method === "GET") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const projectId = tasksMatch[1];
      const project = getProjects().find((p) => p.id === projectId);
      if (!project) return formatResponse(res, 404, { error: "not found" });

      let tasks = getTasks().filter((t) => t.project_id === projectId);
      if (url.searchParams.get("status")) {
        tasks = tasks.filter((t) => t.status === url.searchParams.get("status"));
      }
      const assigneeId = url.searchParams.get("assignee") || url.searchParams.get("assignee_id");
      if (assigneeId) {
        tasks = tasks.filter((t) => t.assignee_id === assigneeId);
      }

      return formatResponse(res, 200, { tasks });
    }

    // POST /projects/:id/tasks
    if (tasksMatch && method === "POST") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const projectId = tasksMatch[1];
      const body = await parseJsonBody(req);
      const { title, description, priority, assignee_id, due_date, status } = body;
      const project = getProjects().find((p) => p.id === projectId);
      if (!project) return formatResponse(res, 404, { error: "not found" });

      const fields = {};
      if (!title) fields.title = "is required";
      if (!priority) fields.priority = "is required";
      if (Object.keys(fields).length > 0) {
        return formatResponse(res, 400, { error: "validation failed", fields });
      }

      const newTask = {
        id: randomUUID(),
        title,
        description: description || "",
        status: status || "todo",
        priority,
        assignee_id: assignee_id || null,
        due_date: due_date || null,
        project_id: projectId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      db.data.tasks = [...getTasks(), newTask];
      await db.write();
      return formatResponse(res, 201, newTask);
    }

    // PATCH /tasks/:id
    const taskIdMatch = pathname.match(/^\/tasks\/([^/]+)$/);
    if (taskIdMatch && method === "PATCH") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const taskId = taskIdMatch[1];
      const body = await parseJsonBody(req);
      const task = getTasks().find((t) => t.id === taskId);
      if (!task) return formatResponse(res, 404, { error: "not found" });

      const updatedTask = {
        ...task,
        ...body,
        updated_at: new Date().toISOString(),
      };

      db.data.tasks = getTasks().map((t) =>
        t.id === taskId ? updatedTask : t
      );
      await db.write();
      return formatResponse(res, 200, updatedTask);
    }

    // DELETE /tasks/:id
    if (taskIdMatch && method === "DELETE") {
      if (!user) return formatResponse(res, 401, { error: "unauthorized" });
      const taskId = taskIdMatch[1];
      const task = getTasks().find((t) => t.id === taskId);
      if (!task) return formatResponse(res, 404, { error: "not found" });

      db.data.tasks = getTasks().filter((t) => t.id !== taskId);
      await db.write();
      res.writeHead(204);
      return res.end();
    }

    // 404 for unknown routes
    console.log(`No route matched for ${method} ${pathname}`);
    formatResponse(res, 404, { error: "not found" });
  } catch (error) {
    console.error(`[ERROR] ${method} ${pathname}:`, error.message);
    formatResponse(res, 500, { error: "internal server error" });
  }
});

const port = process.env.PORT || 4000;
server.listen(port, () => {
  console.log(`JSON Server with auth is running at http://localhost:${port}`);
});
