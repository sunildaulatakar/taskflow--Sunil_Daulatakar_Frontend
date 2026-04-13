import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Message } from "primereact/message";
import { ProgressSpinner } from "primereact/progressspinner";
import { Toast } from "primereact/toast";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { Navbar } from "../components/Navbar";
import { TaskCard } from "../components/TaskCard";
import { TaskModal } from "../components/TaskModal";
import { api } from "../api/axios";
import type { Project, Task } from "../types";


export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useRef<Toast>(null);

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const pageSizeOptions = [10, 50, 100, 500];
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // Fetch project and tasks on mount
  useEffect(() => {
    fetchProjectDetail();
  }, [id]);

  const fetchProjectDetail = async () => {
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/projects/${id}`);
      
      // Check if session expired (interceptor handled 401)
      if (response.status === 401) {
        return; // Don't process response, interceptor will redirect
      }
      
      setProject(response.data);
      setTasks(response.data.tasks || []);
    } catch (err: any) {
      // Don't show error for 401 as interceptor handles it
      if (err.response?.status !== 401) {
        const errorMsg =
          err.response?.data?.error || "Failed to load project. Please try again.";
        setError(errorMsg);
        toast.current?.show({
          severity: "error",
          summary: "Unable to load project",
          detail: errorMsg,
          life: 5000,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (taskData: Partial<Task>) => {
    if (!id) return;

    setIsCreatingTask(true);
    setTaskError(null);

    try {
      const response = await api.post(`/projects/${id}/tasks`, {
        title: taskData.title,
        description: taskData.description,
        status: taskData.status,
        priority: taskData.priority,
        due_date: taskData.due_date,
        assignee_id: taskData.assignee_id,
      });

      // Check if session expired (interceptor handled 401)
      if (response.status === 401) {
        return; // Don't process response, interceptor will redirect
      }

      setTasks((prev) => [...prev, response.data]);
      setEditingTask(null);
      setShowTaskModal(false);
      toast.current?.show({
        severity: "success",
        summary: "Task created",
        detail: `${response.data.title} was added to ${project?.name || "the project"}`,
        life: 3000,
      });
    } catch (err: any) {
      // Don't show error for 401 as interceptor handles it
      if (err.response?.status !== 401) {
        const errorMsg =
          err.response?.data?.error || "Failed to create task";
        setTaskError(errorMsg);
        toast.current?.show({
          severity: "error",
          summary: "Failed to create task",
          detail: errorMsg,
          life: 5000,
        });
      }
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleUpdateTask = async (taskData: Partial<Task>) => {
    if (!editingTask) return;

    setIsCreatingTask(true);
    setTaskError(null);

    try {
      const response = await api.patch(`/tasks/${editingTask.id}`, {
        title: taskData.title,
        description: taskData.description,
        status: taskData.status,
        priority: taskData.priority,
        due_date: taskData.due_date,
        assignee_id: taskData.assignee_id,
      });

      // Check if session expired (interceptor handled 401)
      if (response.status === 401) {
        return; // Don't process response, interceptor will redirect
      }

      setTasks((prev) =>
        prev.map((t) => (t.id === editingTask.id ? response.data : t))
      );
      setEditingTask(null);
      setShowTaskModal(false);
      toast.current?.show({
        severity: "success",
        summary: "Task updated",
        detail: `${response.data.title} is up to date`,
        life: 3000,
      });
    } catch (err: any) {
      // Don't show error for 401 as interceptor handles it
      if (err.response?.status !== 401) {
        const errorMsg =
          err.response?.data?.error || "Failed to update task";
        setTaskError(errorMsg);
        toast.current?.show({
          severity: "error",
          summary: "Failed to update task",
          detail: errorMsg,
          life: 5000,
        });
      }
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    confirmDialog({
      message: "Are you sure you want to delete this task?",
      header: "Confirm",
      icon: "pi pi-exclamation-triangle",
      accept: async () => {
        setDeletingTaskId(taskId);
        try {
          const response = await api.delete(`/tasks/${taskId}`);
          
          // Check if session expired (interceptor handled 401)
          if (response.status === 401) {
            return; // Don't process response, interceptor will redirect
          }
          
          setTasks((prev) => prev.filter((t) => t.id !== taskId));
          toast.current?.show({
            severity: "success",
            summary: "Task deleted",
            detail: "Task was removed successfully",
            life: 3000,
          });
        } catch (err: any) {
          // Don't show error for 401 as interceptor handles it
          if (err.response?.status !== 401) {
            const errorMsg =
              err.response?.data?.error || "Failed to delete task";
            setError(errorMsg);
            toast.current?.show({
              severity: "error",
              summary: "Delete failed",
              detail: errorMsg,
              life: 5000,
            });
          }
        } finally {
          setDeletingTaskId(null);
        }
      },
    });
  };

  const filteredTasks = statusFilter
    ? tasks.filter((task) => task.status === statusFilter)
    : tasks;

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const searchedAndFilteredTasks = normalizedSearch
    ? filteredTasks.filter((task) => {
        const haystack = `${task.title} ${task.description || ""}`.toLowerCase();
        return haystack.includes(normalizedSearch);
      })
    : filteredTasks;

  const totalPages = Math.max(1, Math.ceil(searchedAndFilteredTasks.length / pageSize));
  const currentPageSafe = Math.min(currentPage, totalPages);
  const visibleTasks = searchedAndFilteredTasks.slice(
    (currentPageSafe - 1) * pageSize,
    currentPageSafe * pageSize
  );

  const taskStats = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "todo").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    done: tasks.filter((t) => t.status === "done").length,
  };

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

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
          <Message
            severity="error"
            text="Project not found"
            style={{ width: "100%" }}
          />
          <Button
            label="Back to Projects"
            icon="pi pi-arrow-left"
            onClick={() => navigate("/projects")}
            className="mt-4"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <Toast ref={toast} />
      <ConfirmDialog />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Button
                icon="pi pi-arrow-left"
                text
                onClick={() => navigate("/projects")}
                className="p-0 h-auto"
              />
              <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            </div>
            {project.description && (
              <p className="text-gray-600 ml-12">{project.description}</p>
            )}
          </div>
         <Button
            label="New Task"
            icon="pi pi-plus"
            onClick={() => setShowTaskModal(true)}
            className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-4 py-2 rounded-lg hover:scale-105 transition"
          />
        </div>

        {/* Error Message */}
        {error && (
          <Message
            severity="error"
            text={error}
            className="w-full mb-6"
            // onClose={() => setError(null)}
            style={{ width: "100%" }}
          />
        )}

        {/* Task Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <div className="text-2xl font-bold text-gray-900">
              {taskStats.total}
            </div>
            <p className="text-gray-600 text-sm">Total Tasks</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <div className="text-2xl font-bold text-gray-900">
              {taskStats.todo}
            </div>
            <p className="text-gray-600 text-sm">To Do</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <div className="text-2xl font-bold text-blue-600">
              {taskStats.inProgress}
            </div>
            <p className="text-gray-600 text-sm">In Progress</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <div className="text-2xl font-bold text-green-600">
              {taskStats.done}
            </div>
            <p className="text-gray-600 text-sm">Done</p>
          </div>
        </div>

        {/* Filter Section */}
        <div className="mb-6 bg-white p-4 rounded-lg shadow">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:gap-5">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                Search tasks
              </label>
              <InputText
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by title or description"
                className="w-80 p-3 rounded-lg border border-gray-300"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                Filter by Status
              </label>
              <Dropdown
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.value)}
                options={[
                  { label: "All Statuses", value: null },
                  { label: "To Do", value: "todo" },
                  { label: "In Progress", value: "in_progress" },
                  { label: "Done", value: "done" },
                ]}
                optionLabel="label"
                optionValue="value"
                className="w-40"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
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

            <div className="text-sm text-gray-600">
              Showing {visibleTasks.length} of {searchedAndFilteredTasks.length}
            </div>

            {(statusFilter || searchQuery) && (
              <Button
                label="Clear All"
                text
                icon="pi pi-times"
                onClick={() => {
                  setStatusFilter(null);
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                severity="secondary"
              />
            )}
          </div>
        </div>

        {/* Tasks Section */}
        {filteredTasks.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
            <p className="text-gray-600 text-lg mb-4">
              {statusFilter ? "No tasks found with this status" : "No tasks yet"}
            </p>
            <Button
              label="Create First Task"
              icon="pi pi-plus"
              onClick={() => {
                setEditingTask(null);
                setShowTaskModal(true);
              }}
            />
          </div>
        ) : searchedAndFilteredTasks.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600 text-lg mb-4">
              No tasks match your search criteria
            </p>
            <Button
              label="Clear Search"
              text
              onClick={() => {
                setSearchQuery("");
                setCurrentPage(1);
              }}
            />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              {visibleTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={(t) => {
                    setEditingTask(t);
                    setShowTaskModal(true);
                  }}
                  onDelete={handleDeleteTask}
                  isDeleting={deletingTaskId === task.id}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

      {/* Task Modal */}
      <TaskModal
        visible={showTaskModal}
        task={editingTask}
        onHide={() => {
          setShowTaskModal(false);
          setEditingTask(null);
          setTaskError(null);
        }}
        onSubmit={editingTask ? handleUpdateTask : handleCreateTask}
        isLoading={isCreatingTask}
        projectId={id || ""}
      />
    </div>
  );
}