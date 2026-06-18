'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

const APP_ICON = 'https://coze-coding-project.tos.coze.site/gen_project_icon/2026-06-18/7652733085540237331_1781793101.png?sign=4903857142-03b81c78d0-0-380454f527f834024f16500a0be3218037a1de9393d33e67ff81bf08cddbba0e';
const APP_NAME = '时光粉色日记';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn, signUp } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLogin) {
      if (!email || !password) {
        setError('请填写邮箱和密码');
        return;
      }
      setLoading(true);
      const { error: signInError } = await signIn(email, password);
      setLoading(false);
      if (signInError) {
        setError(signInError.includes('Invalid login credentials') ? '邮箱或密码错误' : signInError);
        return;
      }
      router.push('/');
    } else {
      if (!email || !password || !confirmPassword) {
        setError('请填写所有字段');
        return;
      }
      if (password.length < 6) {
        setError('密码至少6个字符');
        return;
      }
      if (password !== confirmPassword) {
        setError('两次输入的密码不一致');
        return;
      }
      setLoading(true);
      const { error: signUpError } = await signUp(email, password);
      setLoading(false);
      if (signUpError) {
        setError(signUpError.includes('already registered') ? '该邮箱已注册' : signUpError);
        return;
      }
      router.push('/');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8" style={{ backgroundColor: '#FFF5F8' }}>
      <div className="w-full max-w-sm">
        {/* App Icon and Name */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-full overflow-hidden shadow-md mb-3" style={{ backgroundColor: '#FDDCE6' }}>
            <Image
              src={APP_ICON}
              alt={APP_NAME}
              width={80}
              height={80}
              className="w-full h-full object-cover"
              unoptimized
            />
          </div>
          <h1 className="text-xl font-semibold" style={{ color: '#4A3347' }}>{APP_NAME}</h1>
        </div>

        {/* Form Card */}
        <div className="rounded-2xl p-6 shadow-sm" style={{ backgroundColor: '#FFFFFF' }}>
          {/* Tab Switcher */}
          <div className="flex rounded-xl p-1 mb-6" style={{ backgroundColor: '#FDDCE6' }}>
            <button
              type="button"
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                isLogin ? 'shadow-sm text-white' : 'text-transparent'
              }`}
              style={isLogin ? { backgroundColor: '#F8A4B8', color: '#FFFFFF' } : { color: '#9B8A9E' }}
            >
              登录
            </button>
            <button
              type="button"
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                !isLogin ? 'shadow-sm' : ''
              }`}
              style={!isLogin ? { backgroundColor: '#F8A4B8', color: '#FFFFFF' } : { color: '#9B8A9E' }}
            >
              注册
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#4A3347' }}>邮箱</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="请输入邮箱地址"
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2"
                style={{
                  backgroundColor: '#FFF5F8',
                  color: '#4A3347',
                  border: '1px solid #FDDCE6',
                }}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#4A3347' }}>密码</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2 pr-10"
                  style={{
                    backgroundColor: '#FFF5F8',
                    color: '#4A3347',
                    border: '1px solid #FDDCE6',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: '#9B8A9E' }}
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password (Register only) */}
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: '#4A3347' }}>确认密码</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="请再次输入密码"
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2"
                  style={{
                    backgroundColor: '#FFF5F8',
                    color: '#4A3347',
                    border: '1px solid #FDDCE6',
                  }}
                />
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="text-sm px-3 py-2 rounded-xl" style={{ backgroundColor: '#FDDCE6', color: '#E8758A' }}>
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-medium text-white transition-all duration-200 hover:shadow-md active:scale-[0.98] disabled:opacity-60"
              style={{ backgroundColor: '#F8A4B8' }}
            >
              {loading ? '处理中...' : isLogin ? '登录' : '注册'}
            </button>
          </form>

          {/* Switch Link */}
          <div className="text-center mt-4">
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-sm transition-colors"
              style={{ color: '#E8758A' }}
            >
              {isLogin ? '还没有账号？去注册' : '已有账号？去登录'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
