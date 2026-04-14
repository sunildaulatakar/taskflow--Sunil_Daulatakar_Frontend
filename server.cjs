const jsonServer = require("json-server");
const path = require("path");
const { randomUUID } = require("crypto");

const server = jsonServer.create();
const router = jsonServer.router(path.join(__dirname, "db.json"));
const middlewares = jsonServer.defaults({ static: "public" });

server.use(middlewares);
server.use(jsonServer.bodyParser);

// Rewrite /api requests to root API paths so frontend can use /api prefix.
server.use((req, res, next) => {
  if (req.url.startsWith("/api")) {
    req.url = req.url.replace(/^\/api/, "") || "/";
  }
  next();
});

// Serve the SPA entrypoint for browser refreshes on frontend routes.
server.get("*", (req, res, next) => {
  const accept = req.headers.accept || "";
  const hasExtension = path.extname(req.path) !== "";
  if (req.method === "GET" && accept.includes("text/html") && !hasExtension) {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
  }
  next();
});

const getUsers = (db) => db.get("users");
const getProjects = (db) => db.get("projects");
const getTasks = (db) => db.get("tasks");

const getUserFromToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  if (!token.startsWith("mock-token-")) return null;
  const userId = token.replace("mock-token-", "");
  return getUsers(router.db).find({ id: userId }).value();
};

const requireAuth = (req, res) => {
  const user = getUserFromToken(req);
  if (!user) {
    res.status(401).json({ error: "unauthorized" });
    return null;
  }
  return user;
};

const sendValidationError = (res, fields) => {
  res.status(400).json({ error: "validation failed", fields });
};

server.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return sendValidationError(res, {
      email: !email ? "is required" : undefined,
      password: !password ? "is required" : undefined,
    });
  }

  const user = getUsers(router.db)
    .value()
    .find((u) => u.email === email && u.password === password);

  if (!user) {
    return res.status(404).json({ error: "Invalid email or password" });
  }

  const token = `mock-token-${user.id}`;
  return res.status(200).json({ token, user });
});

server.post("/auth/register", (req, res) => {
  const { name, email, password } = req.body;
  const fields = {};

  if (!name) fields.name = "is required";
  if (!email) fields.email = "is required";
  if (!password) fields.password = "is required";

  if (Object.keys(fields).length > 0) {
    return sendValidationError(res, fields);
  }

  const existing = getUsers(router.db).find({ email }).value();
  if (existing) {
    return res.status(400).json({ error: "Email is already registered" });
  }

  const newUser = {
    id: randomUUID(),
    name,
    email,
    password,
    created_at: new Date().toISOString(),
  };

  getUsers(router.db).push(newUser).write();

  const token = `mock-token-${newUser.id}`;
  return res.status(201).json({ token, user: newUser });
});

server.get("/projects", (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;

  const projects = getProjects(router.db)
    .value()
    .map((project) => {
      const taskCount = getTasks(router.db)
        .filter({ project_id: project.id })
        .value().length;
      return {
        ...project,
        taskCount,
      };
    });

  return res.json({ projects });
});

server.post("/projects", (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;

  const { name, description } = req.body;
  if (!name) {
    return sendValidationError(res, { name: "is required" });
  }

  const newProject = {
    id: randomUUID(),
    name,
    description: description || "",
    owner_id: user.id,
    created_at: new Date().toISOString(),
  };

  getProjects(router.db).push(newProject).write();
  return res.status(201).json({ ...newProject, taskCount: 0 });
});

server.get("/projects/:id", (req, res) => {
  const projectId = req.params.id;
  const project = getProjects(router.db).find({ id: projectId }).value();

  if (!project) {
    return res.status(404).json({ error: "not found" });
  }

  const tasks = getTasks(router.db).filter({ project_id: projectId }).value();
  return res.json({ ...project, tasks });
});

server.patch("/projects/:id", (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;

  const projectId = req.params.id;
  const project = getProjects(router.db).find({ id: projectId }).value();

  if (!project) {
    return res.status(404).json({ error: "not found" });
  }

  const updatedProject = {
    ...project,
    ...req.body,
  };

  getProjects(router.db).find({ id: projectId }).assign(updatedProject).write();
  return res.json(updatedProject);
});

server.delete("/projects/:id", (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;

  const projectId = req.params.id;
  const project = getProjects(router.db).find({ id: projectId }).value();
  if (!project) {
    return res.status(404).json({ error: "not found" });
  }

  getProjects(router.db).remove({ id: projectId }).write();
  getTasks(router.db).remove({ project_id: projectId }).write();
  return res.status(204).send();
});

server.get("/projects/:id/tasks", (req, res) => {
  const projectId = req.params.id;
  const project = getProjects(router.db).find({ id: projectId }).value();

  if (!project) {
    return res.status(404).json({ error: "not found" });
  }

  let tasksQuery = getTasks(router.db).filter({ project_id: projectId });

  if (req.query.status) {
    tasksQuery = tasksQuery.filter({ status: req.query.status });
  }

  if (req.query.assignee || req.query.assignee_id) {
    tasksQuery = tasksQuery.filter({ assignee_id: req.query.assignee || req.query.assignee_id });
  }

  return res.json({ tasks: tasksQuery.value() });
});

server.post("/projects/:id/tasks", (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;

  const projectId = req.params.id;
  const project = getProjects(router.db).find({ id: projectId }).value();
  if (!project) {
    return res.status(404).json({ error: "not found" });
  }

  const { title, description, priority, assignee_id, due_date } = req.body;
  const fields = {};
  if (!title) fields.title = "is required";
  if (!priority) fields.priority = "is required";

  if (Object.keys(fields).length > 0) {
    return sendValidationError(res, fields);
  }

  const newTask = {
    id: randomUUID(),
    title,
    description: description || "",
    status: req.body.status || "todo",
    priority,
    assignee_id: assignee_id || null,
    due_date: due_date || null,
    project_id: projectId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  getTasks(router.db).push(newTask).write();
  return res.status(201).json(newTask);
});

server.patch("/tasks/:id", (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;

  const taskId = req.params.id;
  const task = getTasks(router.db).find({ id: taskId }).value();

  if (!task) {
    return res.status(404).json({ error: "not found" });
  }

  const updatedTask = {
    ...task,
    ...req.body,
    updated_at: new Date().toISOString(),
  };

  getTasks(router.db).find({ id: taskId }).assign(updatedTask).write();
  return res.json(updatedTask);
});

server.delete("/tasks/:id", (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;

  const taskId = req.params.id;
  const task = getTasks(router.db).find({ id: taskId }).value();
  if (!task) {
    return res.status(404).json({ error: "not found" });
  }

  getTasks(router.db).remove({ id: taskId }).write();
  return res.status(204).send();
});

server.use(router);

const port = process.env.PORT || 4000;
server.listen(port, () => {
  console.log(`JSON Server with auth is running at http://localhost:${port}`);
});
