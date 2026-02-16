const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const Agent = require("../models/agentModel");

/* ================= PERMISSION MERGE ================= */
const mergePermissions = (rolePerms = {}, overridePerms = {}) => ({
  view: overridePerms?.view ?? rolePerms?.view ?? false,
  add: overridePerms?.add ?? rolePerms?.add ?? false,
  edit: overridePerms?.edit ?? rolePerms?.edit ?? false,
  delete: overridePerms?.delete ?? rolePerms?.delete ?? false,
  print: overridePerms?.print ?? rolePerms?.print ?? false,
  setup: overridePerms?.setup ?? rolePerms?.setup ?? false
});

/* ================= MAIN AUTH ================= */
const authMiddleware = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    /* =================================================
       1️⃣ TRY USER / ADMIN
    ================================================= */
    const user = await User.findById(decoded.id).populate(
      "role",
      "roleName permissions"
    );

    if (user) {
      if (!user.isActive) {
        return res.status(403).json({ message: "User is inactive" });
      }

      const finalPermissions = mergePermissions(
        user.role?.permissions || {},
        user.permissionsOverride || {}
      );

      req.user = {
        _id: user._id,
        id: user._id,
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        customerCode: user.customerCode,

        role: {
          _id: user.role?._id,
          roleName: user.role?.roleName
        },

        permissions: finalPermissions,
        isAgent: false
      };

      return next();
    }

    /* =================================================
       2️⃣ TRY AGENT
    ================================================= */
    const agent = await Agent.findById(decoded.id);

    if (!agent) {
      return res.status(401).json({ message: "Invalid token" });
    }

    req.user = {
      _id: agent._id,
      id: agent._id,
      userId: agent.userId,
      fullName: agent.agentName,
      email: agent.email,
      customerCode: agent.customerCode || "PEX-ADMIN",

      role: {
        roleName: "agent"
      },

      permissions: {
        view: true,
        add: false,
        edit: false,
        delete: false,
        print: false,
        setup: false
      },

      isAgent: true
    };

    next();

  } catch (err) {
    console.log("AUTH ERROR:", err.message);
    return res.status(401).json({
      message: "Unauthorized",
      error: err.message
    });
  }
};

/* ================= PERMISSION CHECK MIDDLEWARE ================= */
const requirePermission = (permissionKey) => {
  return (req, res, next) => {
    if (!req.user || !req.user.permissions) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!req.user.permissions[permissionKey]) {
      return res.status(403).json({
        message: `You don't have ${permissionKey} permission`
      });
    }

    next();
  };
};

module.exports = {
  authMiddleware,
  requirePermission
};
