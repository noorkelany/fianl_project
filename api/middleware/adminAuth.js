/**
 * Admin Authentication Middleware
 *
 * Protects administrator endpoints by verifying
 * JWT access tokens and administrator permissions.
 */

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");

/**
 * Verifies administrator authentication before
 * allowing access to protected endpoints.
 *
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 * @param {Function} next - Next middleware function.
 */
async function adminAuth(req, res, next) {
  try {
    // Retrieve the authorization header.
    const authorization = req.headers.authorization;

    // Validate the authorization header format.
    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Authentication required",
      });
    }

    // Extract the JWT access token.
    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        error: "Authentication required",
      });
    }

    // Validate JWT configuration.
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT configuration is missing");
    }

    // Verify the token signature, expiration, issuer and audience.
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "therapy-support-api",
      audience: "therapy-support-admin",
    });

    // Validate the administrator identifier.
    if (
      typeof decoded !== "object" ||
      !mongoose.isObjectIdOrHexString(decoded.sub) ||
      typeof decoded.exp !== "number"
    ) {
      return res.status(401).json({
        error: "Invalid token",
      });
    }

    // Verify administrator permissions.
    if (decoded.role !== "admin") {
      return res.status(403).json({
        error: "Access denied",
      });
    }

    // Verify that the administrator account still exists.
    const admin = await Admin.findById(decoded.sub);

    // Ensure the administrator account is active.
    if (!admin || !admin.isActive || admin.role !== "admin") {
      return res.status(403).json({
        error: "Access denied",
      });
    }

    // Attach authenticated administrator details to the request.
    req.admin = {
      id: admin._id.toString(),
      username: admin.username,
      role: admin.role,
    };

    // Continue to the protected endpoint.
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        error: "Token expired",
      });
    }

    if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
      return res.status(401).json({
        error: "Invalid token",
      });
    }

    console.error("Admin authentication failed:", error.name);

    return res.status(500).json({
      error: "Authentication failed",
    });
  }
}

module.exports = adminAuth;
