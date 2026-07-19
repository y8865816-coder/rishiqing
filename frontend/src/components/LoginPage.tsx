import { useState } from "react";
import { Loader2, CheckCircle } from "lucide-react";
import { login, register, fetchMe } from "../api";
import { useStore } from "../store";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const { setUser, setAuthChecked } = useStore();

  const switchMode = (m: "login" | "register") => {
    setMode(m);
    setError("");
    setRegistered(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setRegistered(false);
    if (!username.trim() || !password) {
      setError("请填写用户名和密码");
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        await login(username, password);
        const me = await fetchMe();
        setUser(me);
        setAuthChecked(true);
      } else {
        await register(username, password);
        setRegistered(true);
        setMode("login");
        setUsername("");
        setPassword("");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mb-3 shadow-lg">
            <span className="text-white font-bold text-2xl">日</span>
          </div>
          <h1 className="text-xl font-bold text-gray-800">日事清</h1>
          <p className="text-sm text-gray-400 mt-1">让每一天都清晰有序</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 space-y-5"
        >
          <h2 className="text-lg font-semibold text-gray-700 text-center">
            {mode === "login" ? "登录" : "注册"}
          </h2>

          {registered && (
            <div className="bg-green-50 text-green-600 text-sm px-4 py-2.5 rounded-lg border border-green-100 flex items-center gap-2">
              <CheckCircle size={16} />
              注册成功，请登录
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-500 text-sm px-4 py-2.5 rounded-lg border border-red-100">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-500 mb-1">用户名</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入用户名"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入密码"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-500 text-white rounded-lg font-medium text-sm hover:bg-blue-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            {mode === "login" ? "登录" : "注册"}
          </button>

          <p className="text-center text-sm text-gray-400">
            {mode === "login" ? "还没有账号？" : "已有账号？"}
            <button
              type="button"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
              className="text-blue-500 hover:text-blue-600 font-medium ml-1 transition-colors"
            >
              {mode === "login" ? "立即注册" : "去登录"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
