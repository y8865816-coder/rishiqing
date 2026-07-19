import { useState, useEffect, useCallback } from "react";
import { Plus, Loader2, Columns } from "lucide-react";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useStore } from "../store";
import { fetchTasks, createTask, updateTask, deleteTask, reorderTasks } from "../api";
import type { Task } from "../api";
import TaskCard from "./TaskCard";

const COLUMNS = [
  { key: "todo", label: "待办", headerColor: "bg-gray-500" },
  { key: "doing", label: "进行中", headerColor: "bg-blue-500" },
  { key: "done", label: "已完成", headerColor: "bg-green-500" },
];

function KanbanColumn({
  column,
  tasks,
  onAdd,
  onToggle,
  onEdit,
  onDelete,
}: {
  column: { key: string; label: string; headerColor: string };
  tasks: Task[];
  onAdd: () => void;
  onToggle: (id: number) => void;
  onEdit: (id: number, title: string) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="flex flex-col rounded-xl bg-white border border-gray-200 overflow-hidden">
      <div className={`${column.headerColor} text-white px-4 py-2.5 text-sm font-medium`}>
        <span>{column.label}</span>
        <span className="ml-2 opacity-60 text-xs">({tasks.length})</span>
      </div>

      <SortableContext items={tasks.map((t) => t.id.toString())} strategy={verticalListSortingStrategy}>
        <div className="flex-1 p-3 space-y-2 min-h-[150px]">
          {tasks.map((task) => (
            <SortableKanbanItem
              key={task.id}
              task={task}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>

      <div className="p-2 border-t border-gray-100">
        <button
          onClick={onAdd}
          className="w-full py-2 text-xs text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors flex items-center justify-center gap-1"
        >
          <Plus size={14} /> 添加任务
        </button>
      </div>
    </div>
  );
}

function SortableKanbanItem({
  task,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  onToggle: (id: number) => void;
  onEdit: (id: number, title: string) => void;
  onDelete: (id: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id.toString(),
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard
        task={task}
        linedThrough={false}
        onToggleLine={() => {}}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  );
}

export default function KanbanView() {
  const { currentDate, tasks, setTasks } = useStore();
  const [loading, setLoading] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTasks(currentDate);
      setTasks(data);
    } catch (err) {
      console.error("Failed to load tasks:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleAdd = async (status: string) => {
    try {
      const newTask = await createTask({
        title: "新任务",
        quadrant: "q3",
        date: currentDate,
        sort_order: 0,
      });
      await updateTask(newTask.id, { status });
      setTasks([...tasks, { ...newTask, status }]);
    } catch (err) {
      console.error("Failed to add task:", err);
    }
  };

  const handleToggle = async (id: number) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const newStatus = task.status === "done" ? "todo" : "done";
    try {
      await updateTask(id, { status: newStatus });
      setTasks(tasks.map((t) => (t.id === id ? { ...t, status: newStatus } : t)));
    } catch (err) {
      console.error("Failed to toggle task:", err);
    }
  };

  const handleEdit = async (id: number, title: string) => {
    try {
      await updateTask(id, { title });
      setTasks(tasks.map((t) => (t.id === id ? { ...t, title } : t)));
    } catch (err) {
      console.error("Failed to edit task:", err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteTask(id);
      setTasks(tasks.filter((t) => t.id !== id));
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeTask = tasks.find((t) => t.id.toString() === active.id);
    const overTask = tasks.find((t) => t.id.toString() === over.id);
    if (!activeTask) return;

    const newStatus = overTask?.status || activeTask.status;

    const statusTasks = tasks.filter((t) => t.status === newStatus).sort(
      (a, b) => a.sort_order - b.sort_order
    );
    const oldIdx = statusTasks.findIndex((t) => t.id.toString() === active.id);
    const newIdx = statusTasks.findIndex((t) => t.id.toString() === over.id);

    if (oldIdx === -1) {
      statusTasks.splice(newIdx, 0, activeTask);
    } else {
      const [removed] = statusTasks.splice(oldIdx, 1);
      statusTasks.splice(newIdx, 0, removed);
    }

    const reorderItems = statusTasks.map((t, i) => ({
      id: t.id,
      quadrant: t.quadrant,
      sort_order: i,
    }));

    const updated = tasks.map((t) => {
      const reordered = reorderItems.find((r) => r.id === t.id);
      if (reordered) {
        return { ...t, status: newStatus, sort_order: reordered.sort_order };
      }
      return t;
    });

    setTasks(updated);
    try {
      await reorderTasks(reorderItems);
      await updateTask(activeTask.id, { status: newStatus });
    } catch (err) {
      console.error("Failed to move task:", err);
      loadTasks();
    }
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div className="flex items-center gap-2 mb-4">
        <Columns size={20} className="text-blue-500" />
        <h2 className="text-lg font-semibold text-gray-700">看板视图</h2>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="animate-spin text-gray-400" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = tasks
              .filter((t) => t.status === col.key)
              .sort((a, b) => a.sort_order - b.sort_order);
            return (
              <KanbanColumn
                key={col.key}
                column={col}
                tasks={colTasks}
                onAdd={() => handleAdd(col.key)}
                onToggle={handleToggle}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            );
          })}
        </div>
      )}
    </DndContext>
  );
}
