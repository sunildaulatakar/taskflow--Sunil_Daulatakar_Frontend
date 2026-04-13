import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
import { ProgressSpinner } from "primereact/progressspinner";
import { Toast } from "primereact/toast";
import { Navbar } from "../components/Navbar";
import { api } from "../api/axios";
import type { Project } from "../types";

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const pageSizeOptions = [10, 50, 100, 500];
  const toast = useRef<Toast>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/projects");
      
      // Check if session expired (interceptor handled 401)
      if (response.status === 401) {
        return; // Don't process response, interceptor will redirect
      }
      
      const loadedProjects = response.data.projects || response.data || [];
      setProjects(loadedProjects);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error || "Failed to load projects.";
      setError(errorMsg);
      toast.current?.show({
        severity: "error",
        summary: "Load failed",
        detail: errorMsg,
      });
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = "Project name is required";
    } else if (formData.name.length < 3) {
      errors.name = "Minimum 3 characters required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateProject = async () => {
    if (!validateForm()) return;

    setIsCreating(true);
    try {
      const response = await api.post("/projects", {
        name: formData.name,
        description: formData.description || undefined,
      });

      // Check if session expired (interceptor handled 401)
      if (response.status === 401) {
        return; // Don't process response, interceptor will redirect
      }

      setProjects((prev) => [...prev, response.data]);
      setFormData({ name: "", description: "" });
      setShowCreateDialog(false);
    } finally {
      setIsCreating(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredProjects = normalizedSearch
    ? projects.filter((project) => {
        const haystack = `${project.name} ${project.description || ""}`.toLowerCase();
        return haystack.includes(normalizedSearch);
      })
    : projects;

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / pageSize));
  const currentPageSafe = Math.min(currentPage, totalPages);
  const visibleProjects = filteredProjects.slice(
    (currentPageSafe - 1) * pageSize,
    currentPageSafe * pageSize
  );

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <ProgressSpinner />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Toast ref={toast} />

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            Projects
          </h1>
          <p className="text-gray-600 text-sm md:text-base mt-1">
            Manage your projects and tasks
          </p>
        </div>

        {/* Error */}
        {error && (
          <Message severity="error" text={error} className="mb-6" />
        )}

        {/* Search + page controls + new project */}
        <div className="flex flex-col gap-4 mb-6 md:flex-row md:items-end md:gap-3 md:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search projects
              </label>
              <InputText
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by name or description"
                className="w-80 p-3 rounded-lg border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Page size
              </label>
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="w-32 p-3 rounded-lg border border-gray-300 bg-white"
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-sm text-gray-600 md:ml-2">
              Showing {visibleProjects.length} of {filteredProjects.length}
            </div>
          </div>

          <Button
            label="New Project"
            icon="pi pi-plus"
            onClick={() => setShowCreateDialog(true)}
            className="px-5 py-3 text-sm md:text-base font-semibold text-white 
            bg-gradient-to-r from-red-500 to-pink-500
            hover:from-red-600 hover:to-pink-600
            rounded-lg shadow-md transition-all duration-300 transform hover:scale-105"
          />
        </div>

        {projects.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
            <p className="text-gray-600 text-base md:text-lg mb-3">
              No projects yet
            </p>
            <p className="text-gray-500 text-sm md:text-base">
              Create your first project
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-600 text-base md:text-lg mb-3">
              No projects match your search.
            </p>
            <p className="text-gray-500 text-sm md:text-base">
              Try another keyword or clear the search field.
            </p>
          </div>
        ) : (
          /* Cards */
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleProjects.map((project) => (
              <Card
                key={project.id}
                className="rounded-xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer 
                transform hover:-translate-y-1 hover:scale-[1.02]"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <div className="flex flex-col h-full">

                  {/* Title */}
                  <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-2">
                    {project.name}
                  </h3>

                  {/* Description */}
                  <p className="text-gray-600 text-sm md:text-base mb-4 flex-1">
                    {project.description || "No description"}
                  </p>

                  {/* Task count */}
                  <div className="text-xs text-gray-500 mb-4">
                    {project.tasks?.length
                      ? `${project.tasks.length} task${project.tasks.length !== 1 ? "s" : ""
                      }`
                      : "No tasks"}
                  </div>

                  {/* View Button */}
                  <Button
                    label="View Tasks"
                    text
                    className="justify-start px-1 py-1 text-indigo-600 
                    hover:text-indigo-800 hover:bg-indigo-50 
                    rounded transition-all duration-200"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/projects/${project.id}`);
                    }}
                  />
                </div>
              </Card>
            ))}
          </div>

            {totalPages > 1 && (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-gray-600">
                  Page {currentPageSafe} of {totalPages}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    label="Previous"
                    disabled={currentPageSafe === 1}
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    className="px-4 py-2"
                  />
                  <Button
                    label="Next"
                    disabled={currentPageSafe === totalPages}
                    onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                    className="px-4 py-2"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Dialog */}
      <Dialog
        header="Create New Project"
        visible={showCreateDialog}
        onHide={() => {
          setShowCreateDialog(false);
          setFormData({ name: "", description: "" });
          setFormErrors({});
        }}
        modal
        style={{ width: "95vw", maxWidth: "600px" }}
      >
        <div className="space-y-4">
          {formErrors.submit && (
            <Message severity="error" text={formErrors.submit} />
          )}

          <div>
            <label className="block text-sm font-medium mb-1">
              Project Name *
            </label>
            <InputText
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              className={`w-full p-3 rounded-lg border ${formErrors.name ? "border-red-500" : "border-gray-300"
                }`}
            />
            {formErrors.name && (
              <p className="text-red-500 text-sm mt-1">
                {formErrors.name}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Description
            </label>
            <InputTextarea
              rows={3}
              value={formData.description}
              onChange={(e) =>
                handleInputChange("description", e.target.value)
              }
              className="w-full p-3 rounded-lg border border-gray-300"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              label="Cancel"
              severity="secondary"
              onClick={() => setShowCreateDialog(false)}
              className="px-5 py-3 text-sm md:text-base rounded-lg"
            />

            <Button
              label={isCreating ? "Creating..." : "Create"}
              loading={isCreating}
              onClick={handleCreateProject}
              className="px-6 py-3 text-sm md:text-base rounded-lg 
    bg-gray-900 text-white border-none 
    hover:bg-gray-800 transition"
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}