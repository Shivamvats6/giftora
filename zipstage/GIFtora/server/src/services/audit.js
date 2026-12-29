import { ActivityLog } from '../models/index.js';

/** Records a sensitive admin action. Never throws and never stores secrets. */
export async function audit(req, action, entity, entityId, summary, meta) {
  try {
    await ActivityLog.create({ actor: req.user?._id, actorName: req.user?.name, actorRole: req.user?.role, action, entity, entityId: entityId ? String(entityId) : undefined, summary, meta, ip: req.ip });
  } catch (e) { console.error('[audit] failed', e.message); }
}
