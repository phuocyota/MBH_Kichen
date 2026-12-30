import { useEffect, useState } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import backgroundImage from '../assets/Image/can-tin-so.png'
import logoImage from '../assets/Image/logo5.jpg'
import { getZaloAccounts, linkZalo, unlinkZalo } from '../api/zaloAuth'
import { LOGIN_TOAST_KEY } from '../auth/authContext'
import { useAuth } from '../auth/authContext'

function AccountAvatar({ avatar }) {
  const [failed, setFailed] = useState(false)
  if (!avatar || failed)
    return <UserRound className="size-10 shrink-0 rounded-full bg-blue-100 p-2 text-blue-600" aria-hidden="true" />

  const origin = new URL(import.meta.env.VITE_API_URL, window.location.origin).origin
  return (
    <img
      src={/^https?:\/\//i.test(avatar) ? avatar : `${origin}/${avatar.replace(/^\//, '')}`}
      alt=""
      className="size-10 shrink-0 rounded-full object-cover"
      onError={() => setFailed(true)}
    />
  )
}

function LoginPage() {
  const navigate = useNavigate()
  const { login, loginWithZalo } = useAuth()
  const inMiniApp = window.parent !== window
  const [accounts, setAccounts] = useState([])
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formValue, setFormValue] = useState({
    email: '',
    password: '',
  })
  const [errorMessage, setErrorMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (!inMiniApp) return
    const controller = new AbortController()
    getZaloAccounts(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted && Array.isArray(items))
          setAccounts(items.filter((item) => item?.userId != null))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [inMiniApp])

  function handleChange(event) {
    const { name, value } = event.target

    setFormValue((currentValue) => ({
      ...currentValue,
      [name]: value,
    }))
    setErrorMessage('')
  }

  function finishLogin() {
    sessionStorage.setItem(LOGIN_TOAST_KEY, 'Đăng nhập thành công')
    navigate('/dashboard')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setErrorMessage('')
    const { email, password } = formValue
    try {
      await login(email, password, 'KITCHEN')
      if (inMiniApp && remember) await linkZalo(email, password)
      finishLogin()
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleZaloLogin(userId) {
    if (busy) return
    setBusy(true)
    setErrorMessage('')
    try {
      await loginWithZalo(userId)
      finishLogin()
    } catch {
      setErrorMessage('Không thể đăng nhập bằng Zalo')
    } finally {
      setBusy(false)
    }
  }

  async function handleUnlink({ userId, fullName }) {
    if (busy || !window.confirm(`Gỡ liên kết Zalo của ${fullName}?`)) return
    setBusy(true)
    setErrorMessage('')
    try {
      const result = await unlinkZalo(userId)
      if (result?.linked !== false) throw new Error()
      setAccounts((items) => items.filter((item) => item.userId !== userId))
    } catch {
      setErrorMessage('Không thể gỡ liên kết Zalo')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main
      className="relative grid safe-page min-h-dvh place-items-center bg-cover bg-center [--space-x:1rem] [--space-y:2rem]"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="absolute inset-0 bg-white/20" aria-hidden="true" />

      <section className="relative w-full max-w-md rounded-xl bg-white px-8 py-9 shadow-2xl shadow-slate-900/20 sm:px-10">
        <div className="flex flex-col items-center">
          <img
            className="size-20 rounded-full object-cover shadow-md shadow-slate-900/10"
            src={logoImage}
            alt="KIDO Edu"
          />
          <h1 className="mt-5 text-center text-xl font-bold tracking-normal text-slate-950">
            Đăng nhập hệ thống nhân viên bếp
          </h1>
        </div>

        {accounts.length > 0 && (
          <section className="mt-6 space-y-2">
            <h2 className="text-sm font-semibold text-slate-700">Tiếp tục với Zalo</h2>
            {accounts.map((account) => (
              <div key={account.userId} className="flex items-center rounded-lg bg-blue-50">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleZaloLogin(account.userId)}
                  className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left disabled:opacity-60"
                >
                  <AccountAvatar avatar={account.avatar} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-blue-800">{account.fullName}</span>
                    <span className="block truncate text-xs text-slate-600">{account.email}</span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUnlink(account)}
                  className="p-3 text-sm text-slate-600 hover:text-red-600 disabled:opacity-60"
                >
                  Gỡ
                </button>
              </div>
            ))}
          </section>
        )}

        <form className="mt-9 space-y-6" onSubmit={handleSubmit}>
          <div>
            <div className="flex items-center justify-center gap-2 border-b-2 border-blue-600 pb-2 text-sm font-semibold text-blue-600">
              <UserRound size={17} aria-hidden="true" />
              Tài khoản
            </div>
          </div>

          <label className="flex items-center gap-3 border-b border-slate-300 pb-3 text-slate-500 focus-within:border-blue-600 focus-within:text-blue-600">
            <Mail size={19} aria-hidden="true" />
            <span className="sr-only">Email nhân viên</span>
            <input
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              name="email"
              onChange={handleChange}
              placeholder="Email nhân viên"
              required
              type="email"
              value={formValue.email}
            />
          </label>

          <label className="flex items-center gap-3 border-b border-slate-300 pb-3 text-slate-500 focus-within:border-blue-600 focus-within:text-blue-600">
            <LockKeyhole size={19} aria-hidden="true" />
            <span className="sr-only">Mật khẩu</span>
            <input
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              name="password"
              onChange={handleChange}
              placeholder="Mật khẩu"
              required
              type={showPassword ? 'text' : 'password'}
              value={formValue.password}
            />
            <button
              className="text-slate-500 transition hover:text-blue-600"
              type="button"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </label>

          {inMiniApp && (
            <div>
              <label className="flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={remember}
                  disabled={busy}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                Lần sau đăng nhập bằng Zalo
              </label>
              <p className="mt-1 pl-5 text-xs text-slate-500">Chỉ bật khi đây là Zalo của riêng bạn</p>
            </div>
          )}

          <div className="flex justify-end">
            <a
              className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
              href="#forgot-password"
            >
              Quên mật khẩu?
            </a>
          </div>

          {errorMessage ? (
            <p className="rounded-md bg-red-50 px-3 py-2 text-center text-sm font-medium text-red-600">
              {errorMessage}
            </p>
          ) : null}

          <button
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200"
            disabled={busy}
            type="submit"
          >
            Đăng nhập
          </button>
        </form>
      </section>
    </main>
  )
}

export default LoginPage
