import { Button } from "primereact/button";
import { Tag } from "primereact/tag";
import { Tooltip } from "primereact/tooltip";
import { format } from "date-fns";
import type { Task } from "../types";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => Promise<void>;
  isDeleting: boolean;
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "high":
      return "danger";
    case "medium":
      return "warning";
    case "low":
      return "info";
    default:
      return "secondary";
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "done":
      return "success";
    case "in_progress":
      return "warning";
    case "todo":
      return "secondary";
    default:
      return "secondary";
  }
};

export const TaskCard = ({
  task,
  onEdit,
  onDelete,
  isDeleting,
}: TaskCardProps) => {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <h4 className="font-semibold text-gray-900 flex-1 pr-2">{task.title}</h4>
        <div className="flex gap-2">
          <Button
            icon="pi pi-pencil"
            rounded
            text
            severity="info"
            size="small"
            onClick={() => onEdit(task)}
            className="p-1"
          />
          <Button
            icon="pi pi-trash"
            rounded
            text
            severity="danger"
            size="small"
            loading={isDeleting}
            onClick={() => onDelete(task.id)}
            className="p-1"
          />
        </div>
      </div>

      {task.description && (
        <p className="text-xl text-gray-600 mb-3">{task.description}</p>
      )}

      <div className="flex gap-2 flex-wrap mb-3">
        <Tag
          value={task.status.replace("_", " ").toUpperCase()}
          severity={getStatusColor(task.status)}
          className="text-xs"
        />
        <Tag
          value={task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
          severity={getPriorityColor(task.priority)}
          className="text-xs"
        />
      </div>

      <div className="text-md text-gray-500 space-y-1">
        {task.due_date && (
          <div>
            <Tooltip  />
            📅 {format(new Date(task.due_date), "MMM dd, yyyy")}
          </div>
        )}
        <div className="text-md text-gray-400">
          Created: {format(new Date(task.created_at), "MMM dd, yyyy")}
        </div>
      </div>
    </div>
  );
};
