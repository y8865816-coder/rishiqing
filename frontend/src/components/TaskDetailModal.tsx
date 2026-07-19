import { useState, useEffect, useRef } from "react";
import { Check, ArrowLeft, RefreshCw, X, MoreHorizontal } from "lucide-react";
import { useStore } from "../store";
import { fetchUsers, updateTask } from "../api";
import type { Task, UserResponse } from "../api";

interface TaskDetailModalProps {
  task: Task;
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onToggle: (id: number) => void;
  onDelete?: (id: number) => void;
}

const AVATAR_COLORS = ["bg-red-500","bg-blue-500","bg-green-500","bg-orange-500","bg-purple-500","bg-pink-500","bg-teal-500","bg-indigo-500"];

function PersonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400">
      <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.2" fill="none" />
      <path d="M3 14c0-3.3 2.2-5 5-5s5 1.7 5 5" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" className="text-gray-400">
      <rect x="1.5" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1" fill="none"/>
      <path d="M1.5 5.5h11" stroke="currentColor" strokeWidth="1" fill="none"/>
      <path d="M5 1v3M9 1v3" stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

function AlarmIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={`${className || "text-gray-400"} flex-shrink-0`}>
      <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <path d="M5 3l-2 2M19 3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M8 22h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function getDeadline(t: Task): Date | null {
  if (t.end_time) return new Date(t.end_time);
  if (t.date) return new Date(t.date + "T23:59:59");
  return null;
}

function getStatusBadge(t: Task): { label: string; cls: string } | null {
  if (t.status === "done") return { label: "已完成", cls: "bg-green-100 text-green-600 border-green-200" };
  const deadline = getDeadline(t);
  if (!deadline) return null;
  const now = new Date();
  if (now > deadline) return { label: "已延期", cls: "bg-yellow-100 text-yellow-600 border-yellow-200" };
  return { label: "进行中", cls: "bg-green-100 text-green-600 border-green-200" };
}

function PriorityRow({ t, onTaskUpdate }: { t: Task; onTaskUpdate: (t: Task) => void }) {
  const [showPanel, setShowPanel] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const p = t.priority || "普通";
  let textColor = "text-gray-500";
  if (p === "最高") textColor = "text-red-500";
  else if (p === "较高") textColor = "text-orange-500";
  else if (p === "较低") textColor = "text-green-500";

  const PRIORITIES = [
    { label: "最高", color: "bg-red-500", textColor: "text-red-500" },
    { label: "较高", color: "bg-orange-500", textColor: "text-orange-500" },
    { label: "普通", color: "bg-gray-400", textColor: "text-gray-500" },
    { label: "较低", color: "bg-green-500", textColor: "text-green-500" },
  ];

  useEffect(() => {
    const h = (e: MouseEvent) => { if (panelRef.current && !panelRef.current.contains(e.target as Node)) setShowPanel(false); };
    if (showPanel) { document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }
  }, [showPanel]);

  const selectPriority = async (label: string) => {
    setShowPanel(false);
    try {
      const updated = await updateTask(t.id, { priority: label } as Partial<Task>);
      onTaskUpdate(updated);
    } catch (err) { console.error("Failed to update priority:", err); }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 w-20">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400">
          <path d="M8 2C5 2 2 5 2 7c0 1 .8 2 1.5 2.5L5 11v2l2 1 1-1.5L6 12v-2h2l2 2-2 2 1 1.5 2-1v-2l1.5-1.5C13.2 9 14 8 14 7c0-2-3-5-6-5z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
          <path d="M6 9h4" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
        </svg>
        <span className="text-sm text-gray-500">优先级</span>
      </div>
      <div ref={panelRef} className="relative">
        <button type="button" onClick={() => setShowPanel(!showPanel)} className={"text-sm font-medium hover:opacity-80 transition-opacity " + textColor}>{p}</button>
        {showPanel && (
          <div className="absolute left-0 top-full mt-1 w-32 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-[9999]">
            {PRIORITIES.map(pri => (
              <button key={pri.label} type="button" onClick={() => selectPriority(pri.label)} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
                <span className={"w-2 h-2 rounded-full flex-shrink-0 " + pri.color} />
                <span className="flex-1 text-left">{pri.label}</span>
                {p === pri.label && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-blue-500 flex-shrink-0"><path d="M2 7l3.5 3.5L12 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TaskDetailModal({ task, onClose, onUpdate, onToggle, onDelete }: TaskDetailModalProps) {
  const { user } = useStore();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(task);
  const [description, setDescription] = useState(task.description || "");
  const [editingDesc, setEditingDesc] = useState(false);
  const descRef = useRef<HTMLTextAreaElement>(null);

  const [showReminder, setShowReminder] = useState(false);
  const [reminders, setReminders] = useState<string[]>([]);
  const [showCustomReminder, setShowCustomReminder] = useState(false);
  const [customReminderDate, setCustomReminderDate] = useState("");
  const [customReminderTime, setCustomReminderTime] = useState("09:30");
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
  const reminderRef = useRef<HTMLDivElement>(null);
  const [taskMembers, setTaskMembers] = useState<number[]>(() => {
    try { return t.members ? JSON.parse(t.members) : (t.executor_id ? [t.executor_id] : (user ? [user.id] : [])); }
    catch { return t.executor_id ? [t.executor_id] : (user ? [user.id] : []); }
  });
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const memberPickRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(task.progress || (task.status === "done" ? 100 : task.status === "doing" ? 50 : 0));

  const applyUpdate = (updated: Task) => { setT(updated); onUpdate(updated); };

  useEffect(() => {
    fetchUsers().then(setAllUsers).catch(() => {});
    if (task.reminders) {
      try {
        const data = JSON.parse(task.reminders);
        if (data.builtin) setReminders(data.builtin);
        if (data.custom) { setCustomReminderDate(data.custom.date || ""); setCustomReminderTime(data.custom.time || "09:30"); setSelectedUsers(data.custom.userIds || []); }
      } catch {}
    }
  }, [task.reminders]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (reminderRef.current && !reminderRef.current.contains(e.target as Node)) setShowReminder(false); };
    if (showReminder) { document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }
  }, [showReminder]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (memberPickRef.current && !memberPickRef.current.contains(e.target as Node)) setShowMemberPicker(false); };
    if (showMemberPicker) { document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }
  }, [showMemberPicker]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false); };
    if (showMenu) { document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }
  }, [showMenu]);



  const saveDescription = async () => {
    if (!editingDesc) return;
    try {
      const updated = await updateTask(t.id, { description } as Partial<Task>);
      applyUpdate(updated); setEditingDesc(false);
    } catch (err) { console.error("Failed to save description:", err); }
  };

  const saveProgress = async (val: number) => {
    setProgress(val);
    try {
      const updated = await updateTask(t.id, { progress: val } as Partial<Task>);
      applyUpdate(updated);
    } catch (err) { console.error("Failed to save progress:", err); }
  };

  const saveReminders = async () => {
    let json = "";
    if (reminders.length > 0 || (customReminderDate && customReminderTime)) {
      const data: Record<string,unknown> = {};
      if (reminders.length > 0) data.builtin = reminders;
      if (customReminderDate && customReminderTime) data.custom = { date: customReminderDate, time: customReminderTime, userIds: selectedUsers };
      json = JSON.stringify(data);
    }
    try {
      const updated = await updateTask(t.id, { reminders: json } as Partial<Task>);
      applyUpdate(updated);
    } catch (err) { console.error("Failed to save reminders:", err); }
  };

  const formatTime = () => {
    if (t.start_time && t.end_time) return t.start_time.replace("T"," ").slice(5) + " - " + t.end_time.replace("T"," ").slice(5);
    if (t.start_time) return t.start_time.replace("T"," ").slice(5);
    if (t.end_time) return <span>今天 <span className="text-gray-400">- {t.end_time.replace("T"," ").slice(5)}</span></span>;
    return "今天";
  };

  const statusBadge = getStatusBadge(t);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 animate-fade-in" onClick={onClose} onPointerDown={(e) => e.stopPropagation()}>
      <div className="bg-white rounded-2xl shadow-2xl w-[800px] max-h-[95vh] overflow-visible animate-modal-in" onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
        <div className="flex items-center gap-4 px-8 py-5 border-b border-gray-100">
          <button type="button" onClick={() => onToggle(t.id)} className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${t.status === "done" ? "bg-green-500 border-green-500 text-white" : "border-gray-300 hover:border-green-400"}`}>
            {t.status === "done" && <Check size={13} />}
          </button>
          <p className={`text-lg font-bold flex-1 ${t.status === "done" ? "line-through text-gray-400" : "text-gray-800"}`}>{t.title}</p>
          {onDelete && (
            <div ref={menuRef} className="relative">
              <button type="button" onClick={() => setShowMenu(!showMenu)} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100">
                <MoreHorizontal size={20} />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-[9999]">
                  <button type="button" onClick={() => { setShowMenu(false); onClose(); onDelete(t.id); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-red-400 flex-shrink-0"><path d="M2 4h10M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M11 4v7a1 1 0 01-1 1H4a1 1 0 01-1-1V4" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 7v3M8 7v3" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round"/></svg>
                    删除任务
                  </button>
                </div>
              )}
            </div>
          )}
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={20} /></button>
        </div>

        <div className="px-8 py-6 space-y-6">
          {/* Description */}
          <div>
            {editingDesc || !description ? (
              <textarea ref={descRef} value={description} onChange={e => setDescription(e.target.value)} onBlur={saveDescription} onFocus={() => setEditingDesc(true)} placeholder="点击添加任务描述" rows={4} className="w-full px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-300 resize-none placeholder-gray-300" />
            ) : (
              <p className="text-sm text-gray-600 cursor-text" onClick={() => { setEditingDesc(true); setTimeout(() => descRef.current?.focus(), 50); }}>
                {description || <span className="text-gray-300">点击添加任务描述</span>}
              </p>
            )}
          </div>

          <div className="border-t border-gray-100" />

          {/* Task Members */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 w-20"><PersonIcon /><span className="text-sm text-gray-500">任务成员</span></div>
            <div ref={memberPickRef} className="relative">
              <button type="button" onClick={() => setShowMemberPicker(!showMemberPicker)} className="flex items-center gap-1 flex-wrap">
                {taskMembers.length === 0 ? (
                  <span className="text-sm text-gray-400">未指定</span>
                ) : taskMembers.map((uid) => {
                  const u = allUsers.find(x => x.id === uid);
                  if (!u) return null;
                  return (
                    <span key={uid} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] bg-blue-50 text-blue-600">
                      <span className={`w-4 h-4 rounded-full ${AVATAR_COLORS[uid % AVATAR_COLORS.length]} text-white flex items-center justify-center text-[8px] font-medium`}>{u.username.charAt(0).toUpperCase()}</span>
                      {u.username}
                    </span>
                  );
                })}
              </button>
              {showMemberPicker && (
                <div className="absolute left-0 top-full mt-1 w-52 bg-white rounded-lg shadow-lg border border-gray-200 z-[9999] overflow-hidden">
                  <div className="px-3 py-2 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">任务成员</span>
                    <button type="button" onClick={() => {
                      if (taskMembers.length === allUsers.length) setTaskMembers([]);
                      else setTaskMembers(allUsers.map(u => u.id));
                    }} className="text-xs text-blue-500 hover:text-blue-600">全选</button>
                  </div>
                  <div className="max-h-48 overflow-auto">
                    {allUsers.map(u => {
                      const checked = taskMembers.includes(u.id);
                      return (
                        <button key={u.id} type="button" onClick={() => setTaskMembers(prev => prev.includes(u.id) ? (prev.length <= 1 ? prev : prev.filter(v => v !== u.id)) : [...prev, u.id])} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
                          <div className={`w-5 h-5 rounded-full ${AVATAR_COLORS[u.id % AVATAR_COLORS.length]} text-white flex items-center justify-center text-[9px] font-medium flex-shrink-0`}>{u.username.charAt(0).toUpperCase()}</div>
                          <span className="flex-1 text-left">{u.username}</span>
                          {checked && <Check size={14} className="text-blue-500 flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="border-t border-gray-100 px-3 py-2 flex justify-end">
                    <button type="button" onClick={async () => {
                      setShowMemberPicker(false);
                      const membersStr = JSON.stringify(taskMembers);
                      try {
                        const updated = await updateTask(t.id, { members: membersStr } as Partial<Task>);
                        applyUpdate(updated);
                      } catch (err) { console.error("Failed to update members:", err); }
                    }} className="text-xs text-blue-500 font-medium">确定</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Time */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 w-20"><CalendarIcon /><span className="text-sm text-gray-500">时间</span></div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700">{formatTime()}</span>
              <button type="button" onClick={() => {}} className="text-gray-400 hover:text-blue-500 transition-colors"><RefreshCw size={14} /></button>
              <div ref={reminderRef} className="relative">
                <button type="button" onClick={() => setShowReminder(!showReminder)} className="text-gray-400 hover:text-blue-500 transition-colors group/alarm">
                  <AlarmIcon className="text-gray-400 group-hover/alarm:text-blue-500 transition-colors" />
                </button>
                {(() => { const d = new Date(t.end_time || (t.date + "T23:59:59")); const now = new Date(); if (t.status !== "done" && now > d) { const days = Math.ceil((now.getTime() - d.getTime()) / 86400000); return <span className="text-xs font-semibold text-red-500 bg-red-50 border border-red-200 px-2 py-0.5 rounded ml-1">{days > 0 ? "延期" + days + "天" : "今日截止"}</span>; } return null; })()}
                {showReminder && (
                  <div className="absolute left-0 top-full mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-[9999] overflow-hidden flex flex-col max-h-80">
                    {showCustomReminder ? (<>
                      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                        <button type="button" onClick={() => setShowCustomReminder(false)} className="text-gray-400 hover:text-gray-600"><ArrowLeft size={16}/></button>
                        <span className="text-sm font-medium text-gray-700">自定义提醒</span><div className="w-4"/>
                      </div>
                      <div className="px-3 py-2 space-y-1 flex-1 overflow-auto">
                        <div className="flex gap-1">
                          <input type="date" value={customReminderDate} onChange={e => setCustomReminderDate(e.target.value)} className="flex-1 px-1.5 py-1 text-xs border border-gray-200 rounded"/>
                          <input type="time" value={customReminderTime} onChange={e => setCustomReminderTime(e.target.value)} className="flex-1 px-1.5 py-1 text-xs border border-gray-200 rounded"/>
                        </div>
                        <div>
                          <div className="flex items-center justify-between"><span className="text-xs text-gray-400">提醒人</span><button type="button" onClick={() => { if (selectedUsers.length === allUsers.length) setSelectedUsers([]); else setSelectedUsers(allUsers.map(u => u.id)); }} className="text-xs text-blue-500">全选</button></div>
                          <div className="max-h-24 overflow-auto">
                            {allUsers.map(u => { const checked = selectedUsers.includes(u.id); return (
                              <button key={u.id} type="button" onClick={() => setSelectedUsers(prev => prev.includes(u.id) ? prev.filter(v => v !== u.id) : [...prev, u.id])} className="w-full flex items-center gap-1.5 px-1 py-1.5 rounded hover:bg-gray-50">
                                <div className={`w-5 h-5 rounded-full ${AVATAR_COLORS[u.id % AVATAR_COLORS.length]} text-white flex items-center justify-center text-[9px] font-medium flex-shrink-0`}>{u.username.charAt(0).toUpperCase()}</div>
                                <span className="text-sm text-gray-600 flex-1 text-left">{u.username}</span>
                                {checked && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-blue-500 flex-shrink-0"><path d="M2 7l3.5 3.5L12 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                              </button>
                            );})}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2 border-t border-gray-100">
                        <button type="button" onClick={() => setShowCustomReminder(false)} className="text-xs text-blue-500">取消</button>
                        <button type="button" onClick={() => { setShowCustomReminder(false); saveReminders(); }} className="text-xs text-blue-500 font-medium">确定</button>
                      </div>
                    </>) : (<>
                      <div className="px-3 py-2 border-b border-gray-100"><span className="text-sm font-medium text-gray-700">任务提醒</span></div>
                      <div className="py-1 flex-1 overflow-auto">
                        {[{label:"当天（9:30）",value:"当天"},{label:"1天前（9:30）",value:"1天前"},{label:"2天前（9:30）",value:"2天前"},{label:"3天前（9:30）",value:"3天前"},{label:"一周前（9:30）",value:"一周前"}].map(opt => { const checked = reminders.includes(opt.value); return (
                          <button key={opt.value} type="button" onClick={() => { setReminders(prev => prev.includes(opt.value) ? prev.filter(v => v !== opt.value) : [...prev, opt.value]); }} className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
                            <span>{opt.label}</span>
                            {checked && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-blue-500 flex-shrink-0"><path d="M2 7l3.5 3.5L12 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                          </button>
                        );})}
                      </div>
                      <div className="border-t border-gray-100 px-3 py-2">
                        <button type="button" onClick={() => setShowCustomReminder(true)} className="w-full flex items-center gap-2 text-sm text-blue-500 hover:text-blue-600">
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0"><circle cx="8" cy="8" r="6" fill="#3b82f6"/><path d="M8 5v6M5 8h6" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round"/></svg>
                          <span>自定义多人提醒</span>
                        </button>
                      </div>
                    </>)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Task Status */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 w-20">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400">
                <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                <path d="M4.5 8l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-sm text-gray-500">任务状态</span>
            </div>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${t.status === "done" ? "bg-green-100 text-green-600 border-green-200" : (statusBadge?.cls || "bg-gray-100 text-gray-500 border-gray-200")}`}>
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" className="flex-shrink-0"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1" fill="none"/><path d="M7 4v3l2 1.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
              {t.status === "done" ? "已完成" : (statusBadge?.label || "待办")}
            </span>
          </div>

          {/* Progress */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 w-20">
              <svg width="16" height="10" viewBox="0 0 20 10" fill="none" className="text-gray-400"><path d="M2 5h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/><circle cx="10" cy="5" r="2.5" stroke="currentColor" strokeWidth="1" fill="none"/><path d="M12.5 5H18" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/></svg>
              <span className="text-sm text-gray-500">进度</span>
            </div>
            <input type="range" min="0" max="100" value={progress} onMouseDown={(e) => e.stopPropagation()} onChange={(e) => saveProgress(Number(e.target.value))} className="w-48 h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:cursor-pointer" />
            <input type="number" min="0" max="100" value={progress} onChange={(e) => { const v = Math.min(100, Math.max(0, Number(e.target.value))); saveProgress(v); }} className="w-16 px-2 py-1 text-sm text-center border border-gray-200 rounded [&::-webkit-inner-spin-button]:opacity-0 [&::-webkit-outer-spin-button]:opacity-0 hover:[&::-webkit-inner-spin-button]:opacity-100 hover:[&::-webkit-outer-spin-button]:opacity-100" />
            <span className="text-sm text-gray-500 font-medium">%</span>
          </div>

          {/* Tag */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 w-20">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400"><path d="M2 2h6l6 6-4 4-6-6V2z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/><circle cx="5" cy="5" r="1" fill="currentColor"/></svg>
              <span className="text-sm text-gray-500">标签</span>
            </div>
            {t.tag ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600"><span className="w-2 h-2 rounded-full bg-blue-500" />{t.tag}</span>
            ) : <span className="text-sm text-gray-300">待添加</span>}
          </div>

          {/* Priority */}
          <PriorityRow t={t} onTaskUpdate={applyUpdate} />
        </div>

        <div className="px-8 py-4 border-t border-gray-100 flex justify-end">
          <button type="button" onClick={() => { saveReminders(); onClose(); }} className="px-4 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">关闭</button>
        </div>
      </div>
    </div>
  );
}