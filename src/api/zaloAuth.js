import axios from 'axios'
import http from './httpClient'

// Dùng chung base URL nhưng không dùng interceptor Bearer và xử lý 401 của bếp.
const zalo = axios.create({
  baseURL: http.defaults.baseURL,
  timeout: http.defaults.timeout,
})
let sequence = 0

async function requestZaloToken(signal) {
  if (window.parent === window) throw new Error('Không ở trong Zalo')

  const requestId = `${Date.now()}-${++sequence}`
  let timer
  let onMessage
  let onAbort
  try {
    return await new Promise((resolve, reject) => {
      onMessage = ({ source, data }) => {
        if (
          source !== window.parent ||
          data?.type !== 'KIDO_ZALO_TOKEN_RESULT' ||
          data.requestId !== requestId
        ) return
        if (data.error || typeof data.accessToken !== 'string' || !data.accessToken)
          return reject(new Error('Không lấy được phiên Zalo'))
        resolve(data.accessToken)
      }
      onAbort = () => reject(new Error('Hết thời gian chờ Zalo'))
      if (signal?.aborted) return onAbort()
      signal?.addEventListener('abort', onAbort)
      window.addEventListener('message', onMessage)
      timer = setTimeout(onAbort, 10000)
      window.parent.postMessage({ type: 'KIDO_ZALO_TOKEN_REQUEST', requestId }, '*')
    })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
    window.removeEventListener('message', onMessage)
  }
}

async function post(action, body, signal) {
  const accessToken = await requestZaloToken(signal)
  const { data } = await zalo.post(
    `/auth/zalo/${action}`,
    { accessToken, portal: 'kitchen', ...body },
    { signal },
  )
  if (!data?.success) throw new Error('Yêu cầu Zalo thất bại')
  return data.data
}

export const getZaloAccounts = (signal) => post('accounts', {}, signal)
export const loginZalo = (userId) => post('login', { userId })
export const unlinkZalo = (userId) => post('unlink', { userId })

export async function linkZalo(username, password) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    await post('link', { username, password }, controller.signal)
  } catch {
    // Liên kết là tùy chọn, vẫn tiếp tục với phiên đăng nhập mật khẩu.
  } finally {
    clearTimeout(timer)
  }
}
