import { useEffect, useRef, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Message } from "primereact/message";
import { Toast } from "primereact/toast";
import { useAuth } from "../api/authContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const toast = useRef<Toast>(null);
  const { login, error: authError } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Check if redirected due to session expiration
    const reason = searchParams.get("reason");
    if (reason === "session_expired") {
      setSessionExpired(true);
      localStorage.removeItem("sessionExpired");
    }

    if (authError) {
      toast.current?.show({
        severity: "error",
        summary: "Login failed",
        detail: authError,
        life: 5000,
      });
    }
  }, [authError, searchParams]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 3) {
      newErrors.password = "Password must be at least 3 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await login(email, password);
      toast.current?.show({
        severity: "success",
        summary: "Login successful",
        detail: "Welcome back!",
        life: 3000,
      });
      navigate("/projects");
    } catch {}
    finally {
      setIsSubmitting(false);
    }
  };

  

  const handleTestLogin = async () => {
    setEmail("test@example.com");
    setPassword("password123");
    setIsSubmitting(true);
    try {
      await login("test@example.com", "password123");
      navigate("/projects");
    } catch {}
    finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      
      {/* Increased width */}
      <div className="w-full max-w-xl">
        <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-100">
          <Toast ref={toast} />

          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-1">TaskFlow</h1>
            <p className="text-gray-600 text-sm">Task Management System</p>
          </div>

          {/* Error */}
          {sessionExpired && (
            <Message 
              severity="warn" 
              text="Your session has expired. Please log in again."
              className="w-full mb-4" 
            />
          )}

          {authError && (
            <Message severity="error" text={authError} className="w-full mb-4" />
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <InputText
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors({ ...errors, email: "" });
                }}
                className={`w-full p-3 text-base rounded-lg border ${
                  errors.email ? "border-red-500" : "border-gray-300"
                } focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
              />
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">{errors.email}</p>
              )}
            </div>
            

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <InputText
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password)
                    setErrors({ ...errors, password: "" });
                }}
                className={`w-full p-3 text-base rounded-lg border ${
                  errors.password ? "border-red-500" : "border-gray-300"
                } focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
              />
              {errors.password && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Button */}
            <Button
              label={isSubmitting ? "Logging in..." : "Login"}
              onClick={handleLogin}
              loading={isSubmitting}
              disabled={isSubmitting}
              className="w-full py-3 text-base font-semibold rounded-lg 
              bg-gradient-to-r from-blue-500 to-indigo-600 
              hover:from-blue-600 hover:to-indigo-700 
              border-none shadow-md transition-all duration-300"
            />
          </form>

          {/* Demo */}
          <div className="mt-5 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-gray-700 mb-2">
              <strong>Demo Credentials:</strong>
            </p>
            <p className="text-sm text-gray-600 mb-1">
              Email:{" "}
              <code className="bg-white px-2 py-1 rounded">
                test@example.com
              </code>
            </p>
            <p className="text-sm text-gray-600 mb-2">
              Password:{" "}
              <code className="bg-white px-2 py-1 rounded">
                password123
              </code>
            </p>

            <Button
              label="Use Demo Account"
              text
              severity="info"
              size="small"
              onClick={handleTestLogin}
              loading={isSubmitting}
              disabled={isSubmitting}
              className="w-full py-2 border border-blue-400 rounded-md hover:bg-blue-100"
            />
          </div>

          {/* Signup */}
          <div className="mt-5 text-center">
            <p className="text-gray-600 text-md">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="text-blue-600 hover:underline font-medium"
              >
                Sign up
              </Link>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}