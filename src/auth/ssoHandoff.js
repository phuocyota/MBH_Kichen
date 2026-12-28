import { AUTH_KEY, LOGIN_TOAST_KEY } from './authContext.js'

const COOKIE_NAME = 'kido_canteen_sso'

function readPayload(token) {
  if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))
    return null

  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}

export function consumeSsoHandoff() {
  try {
    const cookie = document.cookie
      .split(/;\s*/)
      .find((item) => item.startsWith(`${COOKIE_NAME}=`))
    if (!cookie) return

    document.cookie = `${COOKIE_NAME}=; Domain=kidocanteen.kidoedu.vn; Path=/; Max-Age=0; Secure; SameSite=Strict`
    const data = JSON.parse(decodeURIComponent(cookie.slice(COOKIE_NAME.length + 1)))
    const payload = readPayload(data.accessToken)
    if (!['KITCHEN', 'HEAD_CHEF'].includes(payload?.userType)) return

    const { userType, branchId, exp } = payload
    if (!branchId || (typeof branchId !== 'string' && typeof branchId !== 'number'))
      return
    if (typeof branchId === 'string' && !branchId.trim()) return
    if (exp !== undefined && (!Number.isFinite(exp) || exp <= Date.now() / 1000))
      return

    const session = {
      accessToken: data.accessToken,
      userId: payload.userId ?? data.userId,
      userType,
      branchId,
      branchName: payload.branchName ?? data.branchName,
      fullName: data.fullName,
      employeeId: data.employeeId,
    }
    sessionStorage.setItem(AUTH_KEY, JSON.stringify(session))
    sessionStorage.removeItem('kitchen_branch')
    window.history.replaceState(null, '', '/dashboard')
    sessionStorage.setItem(LOGIN_TOAST_KEY, 'Đăng nhập thành công')
  } catch {
    // Vẫn khởi động ứng dụng nếu dữ liệu hỏng hoặc trình duyệt chặn lưu trữ.
  }
}
