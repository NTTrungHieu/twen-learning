import { useState, useEffect } from 'react';
import { motion as fm, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User as UserIcon, Eye, EyeOff, AlertCircle, Sparkles } from 'lucide-react';
import { API_BASE_URL } from '../lib/api';

interface AuthPageProps {
  onAuthSuccess: (token: string) => void;
}

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState<boolean>(true);

  // Form fields
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');

  // UI states
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Clear errors when switching tabs
  useEffect(() => {
    setError(null);
    setEmail('');
    setPassword('');
    setName('');
  }, [isLogin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || (!isLogin && !name)) {
      setError('Vui lòng điền đầy đủ các trường thông tin!');
      return;
    }

    setError(null);
    setLoading(true);

    const url = isLogin
      ? `${API_BASE_URL}/auth/login`
      : `${API_BASE_URL}/auth/register`;

    const payload = isLogin
      ? { email, password }
      : { email, password, name };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Xác thực tài khoản thất bại');
      }

      if (data.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
        onAuthSuccess(data.accessToken);
      } else {
        throw new Error('Không nhận được token xác thực từ máy chủ');
      }
    } catch (err: any) {
      console.error('Lỗi xác thực:', err);
      setError(err.message || 'Có lỗi kết nối xảy ra. Vui lòng kiểm tra lại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 relative flex items-center justify-center p-6 overflow-hidden">
      {/* BACKGROUND GRAPHICS: Floating glowing circles */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[140px] pointer-events-none" />

      {/* MAIN CONTAINER */}
      <fm.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md z-10"
      >
        {/* BRAND LOGO */}
        <div className="text-center mb-8">
          <fm.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="w-16 h-16 bg-gradient-to-tr from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-emerald-500/10"
          >
            <Sparkles className="w-8 h-8 text-slate-950 fill-slate-950/20" />
          </fm.div>
          <h1 className="text-3xl font-black text-white tracking-tight">Twen Learning</h1>
          <p className="text-slate-400 text-sm font-semibold mt-1">Học từ vựng thông minh cùng thuật toán FSRS</p>
        </div>

        {/* AUTH CARD */}
        <div className="bg-slate-900/60 border border-slate-800/80 backdrop-blur-xl rounded-3xl p-8 shadow-2xl">
          {/* TAB BUTTONS */}
          <div className="flex bg-slate-950/60 p-1.5 rounded-2xl border border-slate-800/40 mb-8 relative">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-3 text-sm font-black rounded-xl transition-all duration-200 z-10 ${isLogin ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
            >
              Đăng nhập
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-3 text-sm font-black rounded-xl transition-all duration-200 z-10 ${!isLogin ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
            >
              Đăng ký
            </button>

            {/* Animated Tab Background Indicator */}
            <fm.div
              layout
              className="absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] bg-slate-800 border border-slate-700/50 rounded-xl"
              style={{
                x: isLogin ? '0%' : '100%',
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            />
          </div>

          {/* FORM ERROR BANNER */}
          <AnimatePresence mode="wait">
            {error && (
              <fm.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 overflow-hidden"
              >
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span className="text-xs font-bold leading-relaxed">{error}</span>
                </div>
              </fm.div>
            )}
          </AnimatePresence>

          {/* FORM BODY */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <AnimatePresence mode="popLayout">
              {/* Name Field (Only in Register) */}
              {!isLogin && (
                <fm.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-2"
                >
                  <label className="text-[10px] font-black text-slate-400 tracking-wider uppercase block">Họ và tên</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <UserIcon className="h-5 w-5 text-slate-500" />
                    </div>
                    <input
                      type="text"
                      placeholder="Nguyễn Văn A"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="block w-full pl-11 pr-4 py-3.5 bg-slate-950/50 border-2 border-slate-800/80 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all text-sm font-bold"
                    />
                  </div>
                </fm.div>
              )}
            </AnimatePresence>

            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 tracking-wider uppercase block">Địa chỉ Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3.5 bg-slate-950/50 border-2 border-slate-800/80 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all text-sm font-bold"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 tracking-wider uppercase block">Mật khẩu</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-11 pr-12 py-3.5 bg-slate-950/50 border-2 border-slate-800/80 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all text-sm font-bold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-slate-300 transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* SUBMIT BUTTON */}
            <fm.button
              whileTap={{ scale: 0.98 }}
              disabled={loading}
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-sm py-4 rounded-2xl shadow-lg shadow-emerald-500/10 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : isLogin ? (
                'Đăng nhập tài khoản'
              ) : (
                'Đăng ký tài khoản'
              )}
            </fm.button>
          </form>
          {/* Demo Credentials */}
          <div className="mt-8 pt-6 border-t border-slate-700/50 text-center">
            <p className="text-xs text-slate-400">
              Demo Credentials: <span className="text-slate-200 font-mono">hieu.dev@twentify.com / 123</span>
            </p>
          </div>
        </div>
      </fm.div>
    </div>
  );
}
