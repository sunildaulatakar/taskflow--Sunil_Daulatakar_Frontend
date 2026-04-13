import { useState, useEffect } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { Message } from "primereact/message";
import type { Task } from "../types";


interface TaskModalProps {
  visible: boolean;
  task: Task | null;
  onHide: () => void;
  onSubmit: (taskData: Partial<Task>) => Promise<void>;
  isLoading: boolean;
  error?: string;
  projectId: string;
}

const statusOptions = [
  { label: "To Do", value: "todo" },
  { label: "In Progress", value: "in_progress" },
  { label: "Done", value: "done" },
];

const priorityOptions = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

export const TaskModal = ({
  visible,
  task,
  onHide,
  onSubmit,
  isLoading,
  error,
  projectId,
}: TaskModalProps) => {
  const [formData, setFormData] = useState<Partial<Task>>({
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    due_date: undefined,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        due_date: task.due_date,
        assignee_id: task.assignee_id,
      });
    } else {
      setFormData({
        title: "",
        description: "",
        status: "todo",
        priority: "medium",
        due_date: undefined,
        project_id: projectId,
      });
    }
    setFormErrors({});
  }, [task, visible, projectId]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.title?.trim()) {
      errors.title = "Task title is required";
    } else if (formData.title.length < 3) {
      errors.title = "Title must be at least 3 characters";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      await onSubmit({
        ...formData,
        project_id: projectId,
      });
      // Modal will be closed by parent component on success
    } catch {
      // Error is handled by parent, keep modal open
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <Dialog
      header={task ? "Edit Task" : "Create New Task"}
      visible={visible}
      onHide={onHide}
      modal
      style={{ width: "95vw", maxWidth: "600px" }}
    >
      <div className="space-y-4">

        {error && (
          <Message severity="error" text={error} />
        )}

        {/* Title */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Task Title *
          </label>
          <InputText
            placeholder="Enter task title"
            value={formData.title || ""}
            onChange={(e) => handleInputChange("title", e.target.value)}
            className={`w-full p-3 rounded-lg border ${formErrors.title ? "border-red-500" : "border-gray-300"
              }`}
          />
          {formErrors.title && (
            <p className="text-red-500 text-xs mt-1">{formErrors.title}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Description
          </label>
          <InputTextarea
            placeholder="Enter task description"
            value={formData.description || ""}
            onChange={(e) => handleInputChange("description", e.target.value)}
            rows={3}
            className="w-full p-3 rounded-lg border border-gray-300"
          />
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Status
          </label>
          <Dropdown
            value={formData.status}
            onChange={(e) => handleInputChange("status", e.value)}
            options={statusOptions}
            className="w-full p-2 rounded-lg border border-gray-300"
          />
        </div>

        {/* Priority */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Priority
          </label>
          <Dropdown
            value={formData.priority}
            onChange={(e) => handleInputChange("priority", e.value)}
            options={priorityOptions}
            className="w-full p-2 rounded-lg border border-gray-300"
          />
        </div>

        {/* Due Date */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Due Date
          </label>
         <Calendar
  value={formData.due_date ? new Date(formData.due_date) : null}
  onChange={(e) => handleInputChange("due_date", e.value)}
  showIcon
  dateFormat="dd/mm/yy"
  placeholder="Select due date"
  className="w-full"
  inputClassName="w-full p-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
/>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4">
          <Button
            label="Cancel"
            severity="secondary"
            onClick={onHide}
            disabled={isLoading}
            className="px-5 py-3 text-sm md:text-base rounded-lg"
          />

          <Button
            label={isLoading ? "Saving..." : "Save"}
            loading={isLoading}
            onClick={handleSubmit}
            disabled={isLoading}
            className="px-6 py-3 text-sm md:text-base rounded-lg 
        bg-gray-900 text-white border-none 
        hover:bg-gray-800 transition"
          />
        </div>

      </div>
    </Dialog>
  );
};
