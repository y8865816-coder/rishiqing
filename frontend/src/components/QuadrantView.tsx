import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ArrowLeft, Trash2, Check, MoreHorizontal } from "lucide-react";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useStore } from "../store";
import { fetchTasks, createTask, updateTask, deleteTask, reorderTasks, fetchTags, createTag, updateTag, deleteTag, fetchUsers } from "../api";
import type { Task, Tag, UserResponse } from "../api";
import TaskCard from "./TaskCard";

const QUADRANTS = [
  { key: "q1", label: "重要紧急", barColor: "bg-red-500", textColor: "text-red-600" },
  { key: "q2", label: "重要不紧急", barColor: "bg-orange-500", textColor: "text-orange-600" },
  { key: "q3", label: "不重要紧急", barColor: "bg-blue-500", textColor: "text-blue-600" },
  { key: "q4", label: "不重要不紧急", barColor: "bg-emerald-400", textColor: "text-emerald-600" },
];
function PersonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400">
      <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.2" fill="none" />
      <path d="M3 14c0-3.3 2.2-5 5-5s5 1.7 5 5" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" className="text-gray-400 flex-shrink-0">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1" fill="none" />
      <path d="M7 4v3l2 1.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function AlarmIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-gray-400 flex-shrink-0">
      <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <path d="M5 3l-2 2M19 3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M8 22h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400 flex-shrink-0">
      <path d="M2 2h6l6 6-4 4-6-6V2z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
      <circle cx="5" cy="5" r="1" fill="currentColor" />
      <path d="M10 14l4-4" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function NormalIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400 flex-shrink-0">
      <path d="M8 2C5 2 2 5 2 7c0 1 .8 2 1.5 2.5L5 11v2l2 1 1-1.5L6 12v-2h2l2 2-2 2 1 1.5 2-1v-2l1.5-1.5C13.2 9 14 8 14 7c0-2-3-5-6-5z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
      <path d="M6 9h4" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
function PenLineIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-gray-400 flex-shrink-0">
      <path d="M11 2l3 3-8 8H3v-3l8-8z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
      <path d="M2 14h12" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function ClearCircleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-gray-400 flex-shrink-0">
      <circle cx="8" cy="8" r="6" fill="#d1d5db" />
      <path d="M6 6l4 4M10 6l-4 4" stroke="#ffffff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function PlusCircleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-blue-500 flex-shrink-0">
      <circle cx="8" cy="8" r="6" fill="#3b82f6" />
      <path d="M8 5v6M5 8h6" stroke="#ffffff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const AVATAR_COLORS = ["bg-red-500","bg-blue-500","bg-green-500","bg-orange-500","bg-purple-500","bg-pink-500","bg-teal-500","bg-indigo-500"];
const TAG_COLORS = ["bg-red-500","bg-orange-500","bg-amber-500","bg-yellow-500","bg-lime-500","bg-green-500","bg-emerald-500","bg-teal-500","bg-cyan-500","bg-sky-500","bg-blue-500","bg-indigo-500","bg-violet-500","bg-purple-500","bg-fuchsia-500","bg-pink-500"];
const PRIORITIES = [
  { label: "最高", color: "bg-red-500", textColor: "text-red-500" },
  { label: "较高", color: "bg-orange-500", textColor: "text-orange-500" },
  { label: "普通", color: "bg-gray-400", textColor: "text-gray-500" },
  { label: "较低", color: "bg-green-500", textColor: "text-green-500" },
];

const WEEKDAYS = ["一","二","三","四","五","六","日"];
const MONTHS = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function getDaysInMonth(year: number, month: number) { return new Date(year, month+1, 0).getDate(); }
function getFirstDayOfMonth(year: number, month: number) { const d=new Date(year,month,1).getDay(); return d===0?6:d-1; }

function Calendar({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const today = new Date();
  const pickDate = value ? new Date(value.slice(0,10)) : today;
  const [calYear, setCalYear] = useState(pickDate.getFullYear());
  const [calMonth, setCalMonth] = useState(pickDate.getMonth());
  const prevMonth = () => { if (calMonth===0) { setCalYear(calYear-1); setCalMonth(11); } else setCalMonth(calMonth-1); };
  const nextMonth = () => { if (calMonth===11) { setCalYear(calYear+1); setCalMonth(0); } else setCalMonth(calMonth+1); };
  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay = getFirstDayOfMonth(calYear, calMonth);
  const days: (number|null)[] = [];
  for (let i=0; i<firstDay; i++) days.push(null);
  for (let d=1; d<=daysInMonth; d++) days.push(d);
  const selectDate = (day: number) => {
    const m = String(calMonth+1).padStart(2,"0");
    const d = String(day).padStart(2,"0");
    onChange(`${calYear}-${m}-${d}`);
  };
  const isToday = (day: number) => calYear===today.getFullYear() && calMonth===today.getMonth() && day===today.getDate();
  return (
    <div className="select-none">
      <div className="flex items-center justify-between mb-2">
        <button type="button" onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded"><ChevronLeft size={14}/></button>
        <span className="text-sm font-medium">{MONTHS[calMonth]} {calYear}</span>
        <button type="button" onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded"><ChevronRight size={14}/></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {WEEKDAYS.map(w => <span key={w} className="text-xs text-gray-400">{w}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {days.map((day,idx) => (
          <div key={idx} className="h-7 flex items-center justify-center">
            {day ? (
              <button type="button" onClick={() => selectDate(day)}
                className={`w-7 h-7 rounded-full text-xs flex items-center justify-center transition-colors ${
                  isToday(day) ? "bg-blue-500 text-white font-medium" :
                  value===`${calYear}-${String(calMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}` ? "bg-blue-100 text-blue-600" :
                  "hover:bg-gray-100 text-gray-600"
                }`}
              >{day}</button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
function QuadrantColumn({
  label, barColor, textColor, tasks, onToggleLine, onAdd, onToggle, onEdit, onDelete,
}: {
  label: string; barColor: string; textColor: string; tasks: Task[]; onToggleLine: (id: number) => void;
  onAdd: (title: string, description: string, startTime: string, endTime: string, tag: string, priority: string, reminders: string, members: string) => void;
  onToggle: (id: number) => void; onEdit: (id: number, title: string) => void; onDelete: (id: number) => void;
}) {
  const [showQuadMenu, setShowQuadMenu] = useState(false);
  const [quadMenuHover, setQuadMenuHover] = useState(false);
  const [editingLabel, setEditingLabel] = useState(false);
  const [customLabel, setCustomLabel] = useState("");
  const quadMenuRef = useRef<HTMLDivElement>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDT, setStartDT] = useState("");
  const [endDT, setEndDT] = useState("");
  const [showPicker, setShowPicker] = useState(false);
  const [showTime, setShowTime] = useState(false);
  const [pickingStep, setPickingStep] = useState<"start"|"end">("start");
  const pickingStepRef = useRef(pickingStep);
  const [expanded, setExpanded] = useState(false);
  const [showDesc, setShowDesc] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [showTagPanel, setShowTagPanel] = useState(false);
  const [tagSearch, setTagSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [showEditTagPanel, setShowEditTagPanel] = useState(false);
  const [editingTag, setEditingTag] = useState<{name:string;color:string;originalId?:number;originalName?:string}>({name:"",color:"bg-blue-500"});
  const [editTagName, setEditTagName] = useState("");
  const tagPanelRef = useRef<HTMLDivElement>(null);
  const [showPriorityPanel, setShowPriorityPanel] = useState(false);
  const [priority, setPriority] = useState("普通");
  const priorityRef = useRef<HTMLDivElement>(null);
  const [showReminder, setShowReminder] = useState(false);
  const [reminders, setReminders] = useState<string[]>([]);
  const reminderRef = useRef<HTMLDivElement>(null);
  const [showCustomReminder, setShowCustomReminder] = useState(false);
  const [customReminderDate, setCustomReminderDate] = useState("");
  const [customReminderTime, setCustomReminderTime] = useState("09:30");
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const memberRef = useRef<HTMLDivElement>(null);

  const { user } = useStore();

  const handleSubmit = () => {
    const t = title.trim();
    if (t) {
      let remindersJson = "";
      if (reminders.length > 0 || (customReminderDate && customReminderTime)) {
        const data: Record<string,unknown> = {};
        if (reminders.length > 0) data.builtin = reminders;
        if (customReminderDate && customReminderTime) data.custom = { date: customReminderDate, time: customReminderTime, userIds: selectedUsers };
        remindersJson = JSON.stringify(data);
      }
      const membersStr = JSON.stringify(selectedMembers.length > 0 ? selectedMembers : (user ? [user.id] : []));
      onAdd(t, description.trim(), startDT, endDT, selectedTag, priority, remindersJson, membersStr);
    }
    setTitle(""); setDescription(""); setStartDT(""); setEndDT("");
    setShowDesc(false); setShowTagPanel(false); setShowEditTagPanel(false);
    setTagSearch(""); setSelectedTag(""); setPriority("普通");
    setShowPriorityPanel(false); setSelectedMembers([]); setShowMemberPicker(false); setExpanded(false); setAdding(false);
  };
  const handleCancel = () => {
    setTitle(""); setDescription(""); setStartDT(""); setEndDT("");
    setShowDesc(false); setShowTagPanel(false); setShowEditTagPanel(false);
    setTagSearch(""); setSelectedTag(""); setPriority("普通");
    setShowPriorityPanel(false); setShowPicker(false); setShowTime(false);
    setPickingStep("start"); setExpanded(false); setAdding(false);
  };
  const handleOpen = () => {
    if (adding) return; setAdding(true); if (user) setSelectedMembers([user.id]);
    setTimeout(() => { setExpanded(true); setTimeout(() => titleRef.current?.focus(), 150); }, 10);
  };
  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key==="Tab") { e.preventDefault(); if (!showDesc) { setShowDesc(true); setTimeout(()=>descRef.current?.focus(),50); } }
    if (e.key==="Escape") handleCancel();
  };
  const handleDescKeyDown = (e: React.KeyboardEvent) => { if (e.key==="Tab") e.preventDefault(); if (e.key==="Escape") handleCancel(); };

  const todayStr = new Date().toISOString().slice(0,10);
  const displayLabel = startDT ? (endDT ? `${startDT.replace("T"," ").slice(5)} - ${endDT.replace("T"," ").slice(5)}` : startDT.replace("T"," ").slice(5)) : "今天";
  const openPicker = () => { setPickingStep("start"); setShowTime(false); setShowPicker(true); };
  const currentDT = pickingStep==="start" ? startDT : endDT;
  const selectedHour = currentDT ? currentDT.slice(11,13) : "09";
  const selectedMinute = currentDT ? currentDT.slice(14,16) : "00";
  const hasTime = currentDT && currentDT.length>=16;
  pickingStepRef.current = pickingStep;
  const clampEndDT = (val: string) => {
    if (!startDT || !val) return val;
    if (val < startDT) {
      const d = new Date(startDT);
      d.setHours(d.getHours() + 1);
      return d.toISOString().slice(0, 16);
    }
    return val;
  };
  const advancePicker = () => {
    setTimeout(() => {
      if (pickingStepRef.current === "start") {
        if (!endDT && startDT) {
          const d = new Date(startDT);
          d.setHours(d.getHours() + 1);
          setEndDT(d.toISOString().slice(0, 16));
        }
        setPickingStep("end"); setShowTime(false);
      } else {
        setShowPicker(false); setPickingStep("start");
      }
    }, 150);
  };
  const handleDateChange = (val: string) => {
    if (pickingStepRef.current === "start") {
      setStartDT(val);
    } else {
      setEndDT(clampEndDT(val));
    }
  };
  const handleHourChange = (h: string) => {
    if (pickingStepRef.current === "start") {
      const d = startDT ? startDT.slice(0, 10) : todayStr;
      setStartDT(`${d}T${h}:${selectedMinute}`);
    } else {
      const d = endDT ? endDT.slice(0, 10) : (startDT ? startDT.slice(0, 10) : todayStr);
      setEndDT(clampEndDT(`${d}T${h}:${selectedMinute}`));
    }
    advancePicker();
  };
  const handleMinuteChange = (m: string) => {
    if (pickingStepRef.current === "start") {
      const d = startDT ? startDT.slice(0, 10) : todayStr;
      setStartDT(`${d}T${selectedHour}:${m}`);
    } else {
      const d = endDT ? endDT.slice(0, 10) : (startDT ? startDT.slice(0, 10) : todayStr);
      setEndDT(clampEndDT(`${d}T${selectedHour}:${m}`));
    }
    advancePicker();
  };

  useEffect(() => { fetchTags().then(setUserTags).catch((e:unknown)=>{console.error('fetchTags failed:',e)}); }, []);
  useEffect(() => { fetchUsers().then(setAllUsers).catch((e:unknown)=>{console.error('fetchUsers failed:',e)}); }, []);
  useEffect(() => { const h=(e:MouseEvent)=>{if(tagPanelRef.current&&!tagPanelRef.current.contains(e.target as Node))setShowTagPanel(false);}; if(showTagPanel){document.addEventListener("mousedown",h);return ()=>document.removeEventListener("mousedown",h);} }, [showTagPanel]);
  useEffect(() => { const h=(e:MouseEvent)=>{if(priorityRef.current&&!priorityRef.current.contains(e.target as Node))setShowPriorityPanel(false);}; if(showPriorityPanel){document.addEventListener("mousedown",h);return ()=>document.removeEventListener("mousedown",h);} }, [showPriorityPanel]);
  useEffect(() => { const h=(e:MouseEvent)=>{if(reminderRef.current&&!reminderRef.current.contains(e.target as Node))setShowReminder(false);}; if(showReminder){document.addEventListener("mousedown",h);return ()=>document.removeEventListener("mousedown",h);} }, [showReminder]);
  useEffect(() => { const h=(e:MouseEvent)=>{if(memberRef.current&&!memberRef.current.contains(e.target as Node))setShowMemberPicker(false);}; if(showMemberPicker){document.addEventListener("mousedown",h);return ()=>document.removeEventListener("mousedown",h);} }, [showMemberPicker]);
  useEffect(() => { const h=(e:MouseEvent)=>{if(quadMenuRef.current&&!quadMenuRef.current.contains(e.target as Node))setShowQuadMenu(false);}; if(showQuadMenu){document.addEventListener("mousedown",h);return ()=>document.removeEventListener("mousedown",h);} }, [showQuadMenu]);
  return (
    <div className="flex flex-col rounded-xl bg-white overflow-visible" onMouseEnter={() => setQuadMenuHover(true)} onMouseLeave={() => setQuadMenuHover(false)}>
      <div className="px-4 py-3 flex items-center gap-2.5">
        <span className={`w-1.5 h-6 rounded-full ${barColor} flex-shrink-0`} />
        <span className={`text-base font-bold ${textColor}`}>{customLabel || label}</span>
        <div ref={quadMenuRef} className={`relative ${quadMenuHover ? "opacity-100" : "opacity-0"} transition-opacity`}>
          <button type="button" onClick={() => setShowQuadMenu(!showQuadMenu)} className="flex items-center justify-center">
            <MoreHorizontal size={20} strokeWidth={3} className="text-gray-500" />
          </button>
          {showQuadMenu && (
            <div className="absolute left-0 top-full mt-1 w-44 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-[999] animate-slide-down">
              <button type="button" onClick={() => { setShowQuadMenu(false); setEditingLabel(true); setCustomLabel(customLabel || label); setTimeout(() => labelInputRef.current?.focus(), 50); }} className="w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 text-left">
                修改象限名称
              </button>
              <button type="button" onClick={() => { setShowQuadMenu(false); if (confirm("确定要删除该象限所有任务吗？")) { tasks.forEach(t => onDelete(t.id)); } }} className="w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 text-left">
                删除象限所有任务
              </button>
            </div>
          )}
        </div>
        <button type="button" onClick={handleOpen} className="ml-auto w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-all duration-200 flex-shrink-0 group shadow-sm hover:shadow">
          <svg width="10" height="10" viewBox="0 0 10 10" className="text-gray-500 group-hover:text-white transition-colors">
            <path d="M5 0v10M0 5h10" stroke="currentColor" strokeWidth="1.5" fill="none" />
          </svg>
        </button>

      {editingLabel && (
        <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 flex items-center gap-2">
          <input ref={labelInputRef} value={customLabel} onChange={e => setCustomLabel(e.target.value)} onKeyDown={e => { if (e.key === "Enter") setEditingLabel(false); if (e.key === "Escape") { setEditingLabel(false); setCustomLabel(""); } }} className="flex-1 px-2 py-1 text-sm border border-blue-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-300" placeholder="输入象限名称" />
          <button type="button" onClick={() => setEditingLabel(false)} className="px-2 py-1 text-xs text-blue-500 font-medium">确定</button>
          <button type="button" onClick={() => { setEditingLabel(false); setCustomLabel(""); }} className="px-2 py-1 text-xs text-gray-400">取消</button>
        </div>
      )}      </div>
      <div className={`grid transition-all duration-200 ease-out ${adding?"grid-rows-[1fr]":"grid-rows-[0fr]"}`}>
        <div className={`${adding ? "overflow-visible" : "overflow-hidden"} min-h-0`}>
          <div className={`px-4 py-3 space-y-3 bg-gray-50/80 transition-opacity duration-200 ${expanded?"opacity-100":"opacity-0"}`}>
            <div className={`bg-white border border-gray-200 rounded-lg overflow-hidden transition-all duration-200 ${showDesc?"ring-2 ring-blue-300 border-blue-300":""}`}>
              <textarea ref={titleRef} value={title} onChange={(e)=>setTitle(e.target.value)} onKeyDown={handleTitleKeyDown}
                placeholder="输入任务标题，按Tab输入任务详情" rows={showDesc?1:2}
                className="w-full px-3 py-2 text-sm resize-none focus:outline-none placeholder-gray-400"
              />
              {showDesc && (<>
                <div className="border-t border-dashed border-gray-300 mx-3" />
                <textarea ref={descRef} value={description} onChange={(e)=>setDescription(e.target.value)} onKeyDown={handleDescKeyDown}
                  placeholder="在此输入任务详情" rows={2}
                  className="w-full px-3 py-2 text-sm resize-none focus:outline-none placeholder-gray-400 text-gray-600"
                />
              </>)}
            </div>
            <div className="flex items-center gap-2 px-1 pt-2">
              <PersonIcon />
              <div ref={memberRef} className="relative flex-1">
                {selectedMembers.length === 0 && user ? (
                  <button type="button" onClick={() => setShowMemberPicker(!showMemberPicker)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 transition-colors">
                    <div className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px] font-medium flex-shrink-0">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <span>{user.username}</span>
                  </button>
                ) : (
                  <button type="button" onClick={() => setShowMemberPicker(!showMemberPicker)} className="flex items-center gap-1 flex-wrap">
                    {selectedMembers.map((uid) => {
                      const u = allUsers.find(x => x.id === uid);
                      if (!u) return null;
                      return (
                        <span key={uid} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] bg-blue-50 text-blue-600">
                          <span className={`w-4 h-4 rounded-full ${AVATAR_COLORS[uid % AVATAR_COLORS.length]} text-white flex items-center justify-center text-[8px] font-medium`}>{u.username.charAt(0).toUpperCase()}</span>
                          {u.username}
                        </span>
                      );
                    })}
                    {selectedMembers.length === 0 && user && (
                      <span className="text-sm text-gray-500">{user.username}</span>
                    )}
                  </button>
                )}
                {showMemberPicker && (
                  <div className="absolute left-0 top-full mt-1 w-52 bg-white rounded-lg shadow-lg border border-gray-200 z-[999] overflow-hidden animate-slide-down">
                    <div className="px-3 py-2 border-b border-gray-100 flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">任务成员</span>
                      <button type="button" onClick={() => {
                        if (selectedMembers.length === allUsers.length) setSelectedMembers([]);
                        else setSelectedMembers(allUsers.map(u => u.id));
                      }} className="text-xs text-blue-500 hover:text-blue-600">全选</button>
                    </div>
                    <div className="max-h-40 overflow-auto">
                      {allUsers.map(u => {
                        const checked = selectedMembers.includes(u.id);
                        return (
                          <button key={u.id} type="button" onClick={() => setSelectedMembers(prev => prev.includes(u.id) ? (prev.length <= 1 ? prev : prev.filter(v => v !== u.id)) : [...prev, u.id])} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
                            <div className={`w-5 h-5 rounded-full ${AVATAR_COLORS[u.id % AVATAR_COLORS.length]} text-white flex items-center justify-center text-[9px] font-medium flex-shrink-0`}>{u.username.charAt(0).toUpperCase()}</div>
                            <span className="flex-1 text-left">{u.username}</span>
                            {checked && <Check size={14} className="text-blue-500 flex-shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="border-t border-gray-100 px-3 py-2 flex justify-end">
                      <button type="button" onClick={() => setShowMemberPicker(false)} className="text-xs text-blue-500 font-medium">确定</button>
                    </div>
                  </div>
                )}
              </div>
            </div>            <div className="relative pt-2">
              <div className="flex items-center gap-2.5">
                <button type="button" onClick={openPicker} className="flex items-center gap-2.5 text-base text-gray-600 hover:text-blue-600 transition-colors group relative" title="时间">
                  <ClockIcon />
                  <span className={startDT?"text-blue-600 font-medium":""}>{displayLabel}</span>
                </button>
                <div ref={reminderRef} className="relative">
                  <button type="button" onClick={()=>setShowReminder(!showReminder)} className="text-gray-400 hover:text-blue-500 transition-colors" title="任务提醒">
                    <AlarmIcon />
                  </button>
                  {showReminder && (
                    <div className="absolute left-0 top-full mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-[999] overflow-hidden flex flex-col animate-slide-down">
                      {showCustomReminder ? (<>
                        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                          <button type="button" onClick={()=>setShowCustomReminder(false)} className="text-gray-400 hover:text-gray-600 transition-colors"><ArrowLeft size={16}/></button>
                          <span className="text-sm font-medium text-gray-700">自定义提醒</span><div className="w-4"/>
                        </div>
                        <div className="px-3 py-2 space-y-1 flex-1 overflow-auto">
                          <div>
                            <div className="flex gap-1">
                                <input type="date" value={customReminderDate} onChange={(e)=>setCustomReminderDate(e.target.value)} className="flex-1 px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-300"/>
                                <input type="time" value={customReminderTime} onChange={(e)=>setCustomReminderTime(e.target.value)} className="flex-1 px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-300"/>
                              </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between"><span className="text-xs text-gray-400">提醒人</span>
                              <button type="button" onClick={()=>{if(selectedUsers.length===allUsers.length){setSelectedUsers([]);}else{setSelectedUsers(allUsers.map(u=>u.id));}}} className="text-xs text-blue-500 hover:text-blue-600">全选</button>
                            </div>
                            <div className="space-y-0 max-h-24 overflow-auto">
                              {allUsers.map((u)=>{const checked=selectedUsers.includes(u.id); return (
                                <button key={u.id} type="button" onClick={()=>{setSelectedUsers(prev=>prev.includes(u.id)?prev.filter(v=>v!==u.id):[...prev,u.id]);}} className="w-full flex items-center gap-1.5 px-1 py-1.5 rounded hover:bg-gray-50 transition-colors">
                                  <div className={`w-5 h-5 rounded-full ${AVATAR_COLORS[u.id%AVATAR_COLORS.length]} text-white flex items-center justify-center text-[9px] font-medium flex-shrink-0`}>{u.username.charAt(0).toUpperCase()}</div>
                                  <span className="text-sm text-gray-600 flex-1 text-left">{u.username}</span>
                                  {checked && (<svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-blue-500 flex-shrink-0"><path d="M2 7l3.5 3.5L12 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>)}
                                </button>
                              );})}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 border-t border-gray-100">
                          <button type="button" onClick={()=>setShowCustomReminder(false)} className="text-xs text-blue-500 hover:text-blue-600 transition-colors">取消</button>
                          <button type="button" onClick={()=>setShowCustomReminder(false)} className="text-xs text-blue-500 hover:text-blue-600 font-medium transition-colors">确定</button>
                        </div>
                      </>) : (<>
                        <div className="px-3 py-2 border-b border-gray-100"><span className="text-sm font-medium text-gray-700">任务提醒</span></div>
                        <div className="py-1 flex-1 overflow-auto">
                          {[{label:"当天（9:30）",value:"当天"},{label:"1天前（9:30）",value:"1天前"},{label:"2天前（9:30）",value:"2天前"},{label:"3天前（9:30）",value:"3天前"},{label:"一周前（9:30）",value:"一周前"}].map((opt)=>{const checked=reminders.includes(opt.value); return (
                            <button key={opt.value} type="button" onClick={()=>{setReminders(prev=>prev.includes(opt.value)?prev.filter(v=>v!==opt.value):[...prev,opt.value]);}} className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                              <span>{opt.label}</span>
                              {checked && (<svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-blue-500 flex-shrink-0"><path d="M2 7l3.5 3.5L12 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>)}
                            </button>
                          );})}
                        </div>
                        <div className="border-t border-gray-100 px-3 py-2">
                          <button type="button" onClick={()=>{setShowCustomReminder(true);}} className="w-full flex items-center gap-2 text-sm text-blue-500 hover:text-blue-600 transition-colors">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0"><circle cx="8" cy="8" r="6" fill="#3b82f6"/><path d="M8 5v6M5 8h6" stroke="#ffffff" strokeWidth="1.2" fill="none" strokeLinecap="round"/></svg>
                            <span>自定义多人提醒</span>
                          </button>
                        </div>
                      </>)}
                    </div>
                  )}
                </div>
              </div>
              {showPicker && (
                <div className="absolute left-0 top-full mt-2 z-50 bg-white rounded-xl shadow-lg border border-gray-200 p-5 w-72">
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`text-sm font-medium ${pickingStep==="start"?"text-blue-600":"text-gray-300"}`}>开始</span>
                    <span className="text-gray-300">→</span>
                    <span className={`text-sm font-medium ${pickingStep==="end"?"text-blue-600":"text-gray-300"}`}>结束</span>
                  </div>
                  {!showTime ? (
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-gray-700">{hasTime?`${selectedHour}:${selectedMinute}`:""}</span>
                      <button type="button" onClick={()=>setShowTime(true)} className="text-sm text-blue-500 hover:text-blue-600 font-medium">添加时间</button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-sm text-gray-700">{selectedHour}:{selectedMinute}</span>
                      <select value={selectedHour} onChange={(e)=>handleHourChange(e.target.value)} className="flex-1 px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-300 bg-white">
                        {HOURS.map((h)=><option key={h} value={h}>{h} 时</option>)}
                      </select>
                      <select value={selectedMinute} onChange={(e)=>handleMinuteChange(e.target.value)} className="flex-1 px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-300 bg-white">
                        {MINUTES.map((m)=><option key={m} value={m}>{m} 分</option>)}
                      </select>
                    </div>
                  )}
                  <div className="mb-4"><Calendar value={currentDT} onChange={handleDateChange}/></div>
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={()=>{setStartDT("");setEndDT("");setShowTime(false);setShowPicker(false);setPickingStep("start");}} className="text-sm text-blue-500 hover:text-blue-600 transition-colors">清除日期</button>
                    <button type="button" onClick={()=>{const t=`${todayStr}T09:00`;if(pickingStep==="start"){setStartDT(t);setPickingStep("end");setShowTime(false);}else{setEndDT(t);setShowPicker(false);setPickingStep("start");}}} className="text-sm text-blue-500 hover:text-blue-600 font-medium transition-colors">选择今天</button>
                  </div>
                </div>
              )}
            </div>
            {showMoreMenu && (
              <div className="space-y-2 pt-2 border-t border-gray-200 mt-1">
                <div className="relative">
                  <div className="flex items-center gap-2">
                    <TagIcon />
                    <button type="button" onClick={()=>setShowTagPanel(!showTagPanel)} className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
                      {selectedTag||"添加标签"}
                    </button>
                  </div>
                  {showTagPanel && (
                    <div ref={tagPanelRef} className="absolute left-0 top-full mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-[999] overflow-hidden flex flex-col animate-slide-down">
                      {showEditTagPanel ? (<div>
                        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                          <button type="button" onClick={()=>setShowEditTagPanel(false)} className="text-gray-400 hover:text-gray-600 transition-colors"><ArrowLeft size={16}/></button>
                          <span className="text-sm font-medium text-gray-700">{editingTag.originalId?"编辑标签":"新建标签"}</span>
                          <button type="button" onClick={async()=>{if(editingTag.originalId){await deleteTag(editingTag.originalId);setUserTags(await fetchTags());}setShowEditTagPanel(false);}} className="text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14}/></button>
                        </div>
                        <div className="p-3 space-y-2">
                          <div><span className="text-xs text-gray-400">标签名：</span>
                            <div className="relative flex-1 mt-1">
                              <input type="text" value={editTagName} onChange={(e)=>setEditTagName(e.target.value)} placeholder={editingTag.originalId?undefined:"输入标签名"}
                                className="w-full px-2 py-1.5 pr-7 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-300"/>
                              {editTagName && (<button type="button" onClick={()=>setEditTagName("")} className="absolute right-1.5 top-1/2 -translate-y-1/2 hover:bg-gray-100 rounded"><ClearCircleIcon/></button>)}
                            </div>
                          </div>
                          <div><span className="text-xs text-gray-400">颜色：</span>
                            <div className="grid grid-cols-6 gap-2 mt-1">
                              {TAG_COLORS.map((color)=>(<button key={color} type="button" onClick={()=>setEditingTag({...editingTag,color})} className={`w-7 h-7 rounded-full flex items-center justify-center ${color} transition-transform hover:scale-110`}>
                                {editingTag.color===color && (<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>)}
                              </button>))}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 border-t border-gray-100">
                          <button type="button" onClick={()=>setShowEditTagPanel(false)} className="text-xs text-blue-500 hover:text-blue-600 transition-colors">取消</button>
                          <button type="button" onClick={async()=>{const name=editTagName.trim();if(!name)return;try{if(editingTag.originalId){await updateTag(editingTag.originalId,{name,color:editingTag.color});}else{await createTag({name,color:editingTag.color});}setUserTags(await fetchTags());}catch(err){console.error("Failed to save tag:",err);}setShowEditTagPanel(false);}} className="text-sm text-blue-500 hover:text-blue-600 font-medium transition-colors">确认</button>
                        </div>
                      </div>) : (<>
                        <div className="p-2"><input type="text" value={tagSearch} onChange={(e)=>setTagSearch(e.target.value)} placeholder="搜索标签..." className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-300 placeholder-gray-400"/></div>
                        <div className="border-t border-gray-100">
                          {userTags.filter(t=>t.name.includes(tagSearch)).map((tag)=>(<div key={tag.name} className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer group" onClick={()=>{setSelectedTag(tag.name);setShowTagPanel(false);}}>
                            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${tag.color}`}/><span className="text-sm text-gray-600 flex-1">{tag.name}</span>
                            <button type="button" className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-gray-500 transition-all" onClick={(e)=>{e.stopPropagation();setEditingTag({name:tag.name,color:tag.color,originalName:tag.name,originalId:tag.id});setEditTagName(tag.name);setShowEditTagPanel(true);}}><PenLineIcon/></button>
                          </div>))}
                        </div>
                        <div className="border-t border-gray-100">
                          <button type="button" onClick={()=>{setEditingTag({name:"",color:"bg-blue-500"});setEditTagName("");setShowEditTagPanel(true);}} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-500 hover:bg-gray-50 transition-colors"><PlusCircleIcon/><span>新建标签</span></button>
                        </div>
                      </>)}
                    </div>
                  )}
                </div>
                <div ref={priorityRef} className="relative border-t border-gray-200 pt-2">
                  <button type="button" onClick={()=>setShowPriorityPanel(!showPriorityPanel)} className="flex items-center gap-2 text-sm hover:text-gray-700 transition-colors py-1">
                    <NormalIcon />
                    <span className={PRIORITIES.find(p=>p.label===priority)?.textColor||"text-gray-500"}>{priority}</span>
                  </button>
                  {showPriorityPanel && (
                    <div className="absolute left-0 top-full mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-[999]">
                      {PRIORITIES.map((p)=>(<button key={p.label} type="button" onClick={()=>{setPriority(p.label);setShowPriorityPanel(false);}} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${p.color}`}/><span className="flex-1 text-left">{p.label}</span>
                        {priority===p.label && (<svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-blue-500 flex-shrink-0"><path d="M2 7l3.5 3.5L12 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>)}
                      </button>))}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between pt-1">
              <button type="button" onClick={()=>setShowMoreMenu(!showMoreMenu)} className="text-sm text-blue-500 hover:text-blue-600 flex items-center gap-1 transition-colors font-medium">
                {showMoreMenu?"收起":"更多"} <ChevronDown size={14} className={`transition-transform ${showMoreMenu?"rotate-180":""}`}/>
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleCancel} className="px-4 py-1.5 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors">取消</button>
                <button type="button" onClick={handleSubmit} disabled={!title.trim()} className="px-4 py-1.5 text-xs bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">创建</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <SortableContext items={tasks.map((t)=>t.id.toString())} strategy={verticalListSortingStrategy}>
        <div className="flex-1 px-1 pb-1 min-h-0">
          {tasks.map((task)=>(<SortableTaskItem key={task.id} task={task} onToggleLine={onToggleLine} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete}/>))}
        </div>
      </SortableContext>
    </div>
  );
}

function SortableTaskItem({ task, onToggleLine, onToggle, onEdit, onDelete }: { task: Task; onToggleLine: (id: number) => void; onToggle: (id:number)=>void; onEdit: (id:number,title:string)=>void; onDelete: (id:number)=>void; }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id.toString() });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging?0.5:1 };
  return (<div ref={setNodeRef} style={style} {...attributes} {...listeners}><TaskCard task={task} linedThrough={task.lined} onToggleLine={()=>onToggleLine(task.id)} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete}/></div>);
}

export default function QuadrantView() {
  const { currentDate, tasks, setTasks } = useStore();
  const [_loading, _setLoading] = useState(false);
  const handleToggleLine = async (id: number) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newLined = !task.lined;
    try {
      await updateTask(id, { lined: newLined });
      setTasks(tasks.map(t => t.id === id ? { ...t, lined: newLined } : t));
    } catch(err) { console.error("Failed to toggle lined:", err); }
  };
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const loadTasks = useCallback(async () => { _setLoading(true); try { const data = await fetchTasks(currentDate); setTasks(data); } catch(err) { console.error("Failed to load tasks:",err); } finally { _setLoading(false); } }, [currentDate]);
  useEffect(() => { loadTasks(); }, [loadTasks]);

  const handleAdd = async (quadrant: string, title: string, description = "", startTime = "", endTime = "", tag = "", priority = "普通", reminders = "", members = "") => {
    try { const newTask = await createTask({ title, description, quadrant, date: currentDate, sort_order: 0, tag, priority, reminders, start_time: startTime, end_time: endTime, members }); setTasks([newTask, ...tasks]); } catch(err) { console.error("Failed to add task:",err); }
  };
  const handleToggle = async (id: number) => {
    const task = tasks.find((t)=>t.id===id); if (!task) return; const newStatus = task.status==="done"?"todo":"done";
    try { await updateTask(id, { status: newStatus }); setTasks(tasks.map((t)=>(t.id===id?{...t,status:newStatus}:t))); } catch(err) { console.error("Failed to toggle task:",err); }
  };
  const handleDelete = async (id: number) => { try { await deleteTask(id); setTasks(prev => prev.filter(t => t.id !== id)); } catch(err) { console.error("delete failed:",err); } };
  const handleEdit = async (id: number, title: string) => {
    try { await updateTask(id, { title }); setTasks(tasks.map((t)=>(t.id===id?{...t,title}:t))); } catch(err) { console.error("Failed to edit task:",err); }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event; if (!over||active.id===over.id) return;
    const activeTask = tasks.find((t)=>t.id.toString()===active.id); if (!activeTask) return;
    const overQuadrant = tasks.find((t)=>t.id.toString()===over.id)?.quadrant||activeTask.quadrant;
    const quadrantTasks = tasks.filter((t)=>t.quadrant===overQuadrant).sort((a,b)=>a.sort_order-b.sort_order);
    const oldIndex = quadrantTasks.findIndex((t)=>t.id.toString()===active.id);
    const newIndex = quadrantTasks.findIndex((t)=>t.id.toString()===over.id);
    if (oldIndex===-1) { quadrantTasks.splice(newIndex,0,activeTask); } else { const [removed]=quadrantTasks.splice(oldIndex,1); quadrantTasks.splice(newIndex,0,removed); }
    const reorderItems = quadrantTasks.map((t,i)=>({id:t.id,quadrant:overQuadrant,sort_order:i}));
    const updated = tasks.map((t)=>{const r=reorderItems.find((r)=>r.id===t.id);if(r){return{...t,quadrant:r.quadrant,sort_order:r.sort_order};}return t;});
    setTasks(updated);
    try { await reorderTasks(reorderItems); } catch(err) { console.error("Failed to reorder:",err); loadTasks(); }
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0.5 h-full">
        {QUADRANTS.map((q)=>{const qTasks=tasks.filter((t)=>t.quadrant===q.key).sort((a,b)=>{const aDone=a.status==="done"?2:a.lined?1:0;const bDone=b.status==="done"?2:b.lined?1:0;if(aDone!==bDone)return aDone-bDone;return a.sort_order-b.sort_order;}); return (
          <QuadrantColumn key={q.key} label={q.label} barColor={q.barColor} textColor={q.textColor} tasks={qTasks} onToggleLine={handleToggleLine}
            onAdd={(title,desc,startTime,endTime,tag,priority,reminders,members)=>handleAdd(q.key,title,desc||"",startTime||"",endTime||"",tag||"",priority||"普通",reminders||"",members||"")} onToggle={handleToggle} onEdit={handleEdit} onDelete={handleDelete}/>
        );})}
      </div>
    </DndContext>
  );
}