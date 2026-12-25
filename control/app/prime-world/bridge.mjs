import { sourceAvailable as available, invoke } from '../../lib/prime-world/bridge.mjs'
export { available, invoke }
import { currentSpaceId } from '../../lib/roles/scope.js'
import { isAuthEnabled, SESSION_COOKIE, verifySessionToken } from '../../lib/auth/session.js'

export async function allowed(req) {
  if (!available() || currentSpaceId()!==null) return false
  if (!isAuthEnabled()) return true
  const claims=await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value,process.env.CONTROL_PLANE_PASSWORD)
  return claims?.r==='admin'
}
