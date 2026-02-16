const mongoose = require("mongoose");

const permissionSchema = new mongoose.Schema({
  add: { type: Boolean, default: false },
  edit: { type: Boolean, default: false },
  delete: { type: Boolean, default: false },
  print: { type: Boolean, default: false },
  view: { type: Boolean, default: false },
  setup: { type: Boolean, default: false },
}, { _id: false });

/* 🔹 New: Journal-specific permissions */
const journalPermissionSchema = new mongoose.Schema({
  upload: { type: Boolean, default: false },   // Only Admin
  search: { type: Boolean, default: false },   // Agent/User if allowed
  download: { type: Boolean, default: false }, // Optional control
}, { _id: false });

const roleSchema = new mongoose.Schema({
  roleName: { type: String, required: true, unique: true, trim: true },

  // Existing permissions (unchanged logic)
  permissions: { type: permissionSchema, default: {} },

  // 🔹 New Feature Block (Client Requirement)
  journalPermissions: { type: journalPermissionSchema, default: {} }

}, { timestamps: true });

module.exports = mongoose.model("Role", roleSchema);
