import { Hono } from 'hono'
import { Env } from '../types/hono.js'
import { authCheck, rejectDemoAccess } from '../middleware/authMiddleware.js'
import { GroupController } from '../controllers/groupController.js'
import { createGroupSchema } from '../validators/groupValidators.js'
import { createEventSchema } from '../validators/eventValidators.js'
import { GroupChatController } from '../controllers/groupChatController.js'
import { requireJsonContentType } from '../middleware/requestSecurity.js'
import { rejectDemoWrite, rejectDemoReadSensitive } from '../middleware/demoGuard.js'
import { groupInviteCodeRateLimit } from '../middleware/rateLimit.js'
import { apiWriteRateLimit } from '../middleware/rateLimit.js'

const groupRoutes = new Hono<Env>()

groupRoutes.get('/', authCheck, (c) => GroupController.list(c))
groupRoutes.post('/', requireJsonContentType, authCheck, rejectDemoWrite, (c) => GroupController.create(c))
groupRoutes.post('/join', groupInviteCodeRateLimit, requireJsonContentType, authCheck, rejectDemoWrite, (c) => GroupController.join(c))
groupRoutes.get('/:id/messages', authCheck, rejectDemoReadSensitive, (c) => GroupChatController.list(c))
groupRoutes.post('/:id/messages', requireJsonContentType, authCheck, rejectDemoWrite, (c) => GroupChatController.create(c))
groupRoutes.delete('/:id/leave', authCheck, rejectDemoWrite, (c) => GroupController.leave(c))
groupRoutes.get('/:id', authCheck, rejectDemoReadSensitive, (c) => GroupController.detail(c))
groupRoutes.get('/:id/events', authCheck, rejectDemoReadSensitive, (c) => GroupController.listEvents(c))
groupRoutes.post('/:id/events', requireJsonContentType, authCheck, rejectDemoWrite, async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const result = createEventSchema.safeParse(body)

  if (!result.success) {
    const errors = result.error.issues.map((issue) => issue.message)
    return c.json({ errors }, 400)
  }

  return GroupController.createEvent(c, result.data)
})
// 招待コード再発行（管理者のみ）
groupRoutes.post('/:id/invite-code/rotate', requireJsonContentType, authCheck, rejectDemoWrite, (c) => GroupController.rotateInviteCode(c))
// メンバー削除（管理者のみ）
groupRoutes.delete('/:id/members/:memberId', authCheck, rejectDemoWrite, (c) => GroupController.removeMember(c, Number(c.req.param('memberId'))))

export default groupRoutes