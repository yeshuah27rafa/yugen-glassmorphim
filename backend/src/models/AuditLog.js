const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "AdminUser", default: null },
  action: { type: String, required: true, maxlength: 120 },
  entityType: { type: String, required: true, maxlength: 80 },
  entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  changes: [{ field: { type: String, required: true, maxlength: 120 }, before: { type: mongoose.Schema.Types.Mixed, default: null }, after: { type: mongoose.Schema.Types.Mixed, default: null } }],
  requestId: { type: String, default: "", maxlength: 120 }
}, { timestamps: true });

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
