import { useNavigate } from "react-router-dom";
import { Button } from "primereact/button";
import { useAuth } from "../api/authContext";

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Logo */}
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate("/projects")}
          >
            <i className="pi pi-briefcase text-xl"></i>
            <span className="text-xl font-semibold tracking-wide">
              TaskFlow
            </span>
          </div>

          {/* Right Section */}
          {user && (
            <div className="flex items-center gap-4">

              {/* User Info */}
              <div className="hidden sm:flex flex-col text-right leading-tight">
                <span className="text-sm font-medium">
                  {user.name}
                </span>
                <span className="text-xs text-blue-100">
                  {user.email}
                </span>
              </div>

              {/* Avatar */}
              <div className="w-9 h-9 flex items-center justify-center rounded-full bg-white text-blue-600 font-semibold">
                {user.name?.charAt(0).toUpperCase()}
              </div>

              {/* Logout */}
              <Button
                icon="pi pi-sign-out"
                className="p-button-sm p-button-text text-white hover:bg-blue-500"
                onClick={handleLogout}
                tooltip="Logout"
                tooltipOptions={{ position: "bottom" }}
              />
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};