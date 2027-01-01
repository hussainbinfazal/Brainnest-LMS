import { logger, failServerResponse } from '@repo/shared/server';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

/**
 * Extended Express Request type with authenticated user data.
 *
 * The authMiddleware populates req.user with decoded JWT payload
 * after successful token verification.
 *
 * @interface AuthRequest
 * @extends Request
 * @property {object} [user] - Decoded JWT payload
 * @property {string} user.id - User's MongoDB ObjectId
 * @property {string} [user.email] - User's email
 * @property {string} [user.name] - User's name
 * @property {string} [user.role] - User's role (student, instructor, admin)
 * @property {string} [user.phoneNumber] - User's phone number
 * @property {string} [user.profileImage] - User's profile image URL
 */
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email?: string;
    name?: string;
    role?: string;
    phoneNumber?: string;
    profileImage?: string;
  };
}

/**
 * Express middleware for JWT authentication.
 *
 * This middleware:
 * - Extracts the Bearer token from the Authorization header
 * - Verifies the token using JWT_SECRET
 * - Attaches the decoded user payload to req.user
 * - Calls next() to continue the request chain
 * - Returns 401 if token is missing, invalid, or expired
 *
 * @param req - Express request (augmented with user property)
 * @param res - Express response
 * @param next - Next middleware function
 *
 * @example
 * // Protect a route
 * app.get('/api/protected', authMiddleware, (req, res) => {
 *   // req.user is available here
 *   res.json({ user: req.user });
 * });
 *
 * @throws {401 Unauthorized} If no token, invalid token, or expired token
 * @complexity O(1) - Single JWT verification operation
 */
export const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Extract Authorization header
    const authHeader = req.headers.authorization;

    // Check for Bearer token format
    if (!authHeader?.startsWith('Bearer ')) {
      logger.error('Unauthorized');
      return failServerResponse(res, null, 401, 'Unauthorized');
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.split(' ')[1];

    // Verify JWT token and decode payload
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET!,
    ) as AuthRequest['user'];

    // Attach user to request for downstream handlers
    req.user = decoded;

    // Continue to next middleware/handler
    next();
  } catch (error: unknown) {
    // Handle invalid/expired tokens
    logger.error('Invalid token');
    return failServerResponse(res, error, 401, 'Invalid token');
  }
};