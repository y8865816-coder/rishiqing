import { useState, useRef, useCallback } from "react";
import { Check, Clock } from "lucide-react";
import type { Task } from "../api";
import TaskDetailModal from "./TaskDetailModal";

interface TaskCardProps {
  task: Task;
  linedThrough: boolean;
  onToggleLine: () => void;
  onToggle: (id: number) => void;
  onEdit: (id: number, title: string) => void;
  onDelete?: (id: number) => void;
}

const TAG_DOT_COLORS = ["bg-red-500","bg-orange-500","bg-amber-500","bg-yellow-500","bg-lime-500","bg-green-500","bg-emerald-500","bg-teal-500","bg-cyan-500","bg-sky-500","bg-blue-500","bg-indigo-500","bg-violet-500","bg-purple-500","bg-fuchsia-500","bg-pink-500"];

function getTagColor(tagName: string): string {
  let hash = 0;
  for (let i = 0; i < tagName.length; i++) hash = tagName.charCodeAt(i) + ((hash << 5) - hash);
  return TAG_DOT_COLORS[Math.abs(hash) % TAG_DOT_COLORS.length];
}

function getDeadline(task: Task): Date | null {
  if (task.end_time) return new Date(task.end_time);
  if (task.date) return new Date(task.date + "T23:59:59");
  return null;
}

function getDaysOverdue(task: Task): number {
  if (task.status === "done") return 0;
  const deadline = getDeadline(task);
  if (!deadline) return 0;
  const now = new Date();
  const diff = now.getTime() - deadline.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function getStatusBadge(task: Task): { label: string; cls: string } | null {
  if (task.status === "done") return { label: "已完成", cls: "bg-green-100 text-green-600 border-green-200" };
  const deadline = getDeadline(task);
  if (!deadline) return null;
  const now = new Date();
  if (now > deadline) return { label: "已延期", cls: "bg-yellow-100 text-yellow-600 border-yellow-200" };
  return { label: "进行中", cls: "bg-green-100 text-green-600 border-green-200" };
}

function getProgress(task: Task): number {
  if (task.status === "done") return 100;
  if (task.status === "doing") return 50;
  return task.progress || 0;
}

const POPUP_H = 170;

export default function TaskCard({
  task,
  linedThrough,
  onToggleLine,
  onToggle,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [popupAbove, setPopupAbove] = useState(true);
  const cardRef = useRef<HTMLDivElement>(null);
  const isDone = task.status === "done";
  const tagColor = task.tag ? getTagColor(task.tag) : "bg-blue-500";
  const statusBadge = getStatusBadge(task);
  const overdueDays = getDaysOverdue(task);
  const showStrikethrough = isDone || linedThrough;

  const handleMouseEnter = useCallback(() => {
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      setPopupAbove(rect.top > POPUP_H + 16);
    }
    setShowDetail(true);
  }, []);

  const handleTaskUpdate = (updated: Task) => {
    onEdit(updated.id, updated.title);
  };

  return (
    <>
      {showModal && (
        <TaskDetailModal
          task={task}
          onClose={() => setShowModal(false)}
          onUpdate={handleTaskUpdate}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      )}

      <div
        ref={cardRef}
        className="relative"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setShowDetail(false)}
      >
        {/* Hover Detail Popup */}
        {showDetail && (
          <div className={`absolute left-1/2 -translate-x-1/2 w-72 bg-white rounded-xl shadow-xl border border-gray-200 p-4 z-[100] pointer-events-none ${
            popupAbove ? "bottom-full mb-2" : "top-full mt-2"
          }`}>
            <p className="text-sm font-bold text-gray-800 mb-3">{task.title}</p>
            <div className="space-y-2 text-xs text-gray-500">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-gray-400 flex-shrink-0">
                  <rect x="1.5" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1" fill="none"/>
                  <path d="M1.5 5.5h11" stroke="currentColor" strokeWidth="1" fill="none"/>
                  <path d="M5 1v3M9 1v3" stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round"/>
                </svg>
                <span>{task.start_time || task.end_time || task.date}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-gray-400 flex-shrink-0">
                  <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1" fill="none"/>
                  <path d="M2.5 12.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round"/>
                </svg>
                <span>我</span>
              </div>
              {task.description && (
                <div className="flex items-start gap-2">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-gray-400 flex-shrink-0 mt-0.5">
                    <path d="M3 2h8v10H3V2z" stroke="currentColor" strokeWidth="1" fill="none"/>
                    <path d="M5 5h4M5 7.5h4M5 10h2.5" stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round"/>
                  </svg>
                  <span className="text-gray-500 leading-relaxed">{task.description}</span>
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
              <svg width="20" height="10" viewBox="0 0 20 10" fill="none" className="text-gray-400 flex-shrink-0">
                <path d="M2 5h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
                <circle cx="10" cy="5" r="2.5" stroke="currentColor" strokeWidth="1" fill="none"/>
                <path d="M12.5 5H18" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
              </svg>
              <span className="font-semibold">{getProgress(task)}%</span>
            </div>
          </div>
        )}

        {/* Main Card */}
        <div
          onClick={() => setShowModal(true)}
          className={`group flex items-start gap-3 px-3 py-3 rounded-lg transition-all duration-200 cursor-pointer ${
            isDone
              ? "bg-gray-50/60 opacity-70"
              : "bg-white hover:bg-gray-100"
          }`}
        >
          {/* Square Checkbox */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}
            className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
              isDone
                ? "bg-green-500 border-green-500 text-white opacity-70"
                : "border-gray-300 hover:border-green-400"
            }`}
          >
            {isDone && <Check size={13} />}
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <p
                  className={`text-sm leading-snug ${
                    showStrikethrough ? "line-through text-gray-400" : "text-gray-700"
                  }`}
                >
                  {task.title}
                </p>
                {statusBadge && (
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${statusBadge.cls}`}>
                    <Clock size={12} />
                    {statusBadge.label}
                  </span>
                )}
                {!isDone && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onToggleLine(); }}
                      onMouseEnter={() => setShowTooltip(true)}
                      onMouseLeave={() => setShowTooltip(false)}
                      className="text-sm text-blue-500 hover:text-blue-600 font-medium whitespace-nowrap transition-colors"
                    >
                      {linedThrough ? "取消划线" : "划线"}
                    </button>
                    {showTooltip && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2.5 py-1.5 bg-gray-800 text-white text-[11px] rounded-lg shadow-lg whitespace-nowrap z-50">
                        划线表示我已不再关注该任务了，与任务是否完成无关
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800" />
                      </div>
                    )}
                  </div>
                )}
                {!linedThrough && overdueDays > 0 && (
                  <span className="text-xs font-semibold text-red-500">
                    延期{overdueDays}天
                  </span>
                )}
              </div>
              {task.tag && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-500">
                    <span className={`w-1.5 h-1.5 rounded-full ${tagColor}`} />
                    {task.tag}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}