import { useState, useEffect, useCallback } from "react";
import { Save, Loader2, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { format, addDays, subDays } from "date-fns";
import { useStore } from "../store";
import { fetchJournal, saveJournal } from "../api";

export default function JournalView() {
  const { currentDate, setCurrentDate, journal, setJournal } = useStore();
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadJournal = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJournal(currentDate);
      setJournal(data);
      setContent(data.content || "");
    } catch (err) {
      console.error("Failed to load journal:", err);
      setContent("");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate]);

  useEffect(() => {
    loadJournal();
  }, [loadJournal]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await saveJournal(currentDate, content);
      setJournal(result);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error("Failed to save journal:", err);
    } finally {
      setSaving(false);
    }
  };

  // Auto-save after 3s of no typing
  useEffect(() => {
    if (!journal) return;
    const timer = setTimeout(() => {
      if (content !== journal.content) {
        handleSave();
      }
    }, 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  const goToday = () => setCurrentDate(format(new Date(), "yyyy-MM-dd"));
  const goPrev = () =>
    setCurrentDate(format(subDays(new Date(currentDate), 1), "yyyy-MM-dd"));
  const goNext = () =>
    setCurrentDate(format(addDays(new Date(currentDate), 1), "yyyy-MM-dd"));

  return (
    <div className="flex flex-col h-full">
      {/* Journal's own date header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
          <Clock size={20} className="text-blue-500" />
          工作日志
        </h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              onClick={goPrev}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <input
              type="date"
              value={currentDate}
              onChange={(e) => setCurrentDate(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
            />
            <button
              onClick={goNext}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <button
            onClick={goToday}
            className="px-3 py-1.5 text-xs rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors"
          >
            今天
          </button>
          {saved && (
            <span className="text-xs text-green-500 animate-pulse">已保存</span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            保存日志
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={24} className="animate-spin text-gray-400" />
        </div>
      ) : (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="记录今天的工作内容、收获与反思..."
          className="flex-1 w-full p-6 border border-gray-200 rounded-xl resize-none text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-300 transition-all shadow-sm bg-white"
          style={{ minHeight: "400px" }}
        />
      )}
    </div>
  );
}
