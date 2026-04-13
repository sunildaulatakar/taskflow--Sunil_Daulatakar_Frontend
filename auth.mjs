import { randomUUID } from "crypto";

export default function authMiddleware(req, res, next) {
  if (req.method === "POST" && req.path === "/auth/login") {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const users = req.app.db.get("users").value();
    const user = users.find((u) => u.email === email && u.password === password);
    if (!user) {
      return res.status(404).json({ error: "Invalid email or password" });
    }

    const token = `mock-token-${randomUUID()}`;
    return res.status(200).json({ token, user });
  }

  if (req.method === "POST" && req.path === "/auth/register") {
    const { name, email, password } = req.body;
    const errors = {};
    if (!name) errors.name = "is required";
    if (!email) errors.email = "is required";
    if (!password) errors.password = "is required";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "validation failed", fields: errors });
    }

    const users = req.app.db.get("users").value();
    if (users.find((user) => user.email === email)) {
      return res.status(400).json({ error: "Email is already registered" });
    }

    const newUser = {
      id: randomUUID(),
      name,
      email,
      password,
      created_at: new Date().toISOString(),
    };

    req.app.db.get("users").push(newUser).write();

    const token = `mock-token-${randomUUID()}`;
    return res.status(201).json({ token, user: newUser });
  }

  next();
}
