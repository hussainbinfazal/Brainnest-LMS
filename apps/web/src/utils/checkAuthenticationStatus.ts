import bcrypt from "bcryptjs";
import { AuthenticatedUser, Credentials } from "@/types/auth";
import { logger, validateMongooseId, Wallet } from "@repo/shared/server";
import { connectDB, IUser, User } from "@repo/shared/server";
import { randomUUID } from "node:crypto";

export async function authenticateUser(
  credentials: Credentials
): Promise<AuthenticatedUser | null> {
  try {
    await connectDB(process.env.MONGODB_URI!);

    const user: IUser | null = await User.findOne({
      email: credentials.email,
    }).select("+password");
    if (!user) {
      logger.warn("No user found with this email");
      return null;
    }
    logger.info("User found", {
      user: user._id,
    });

    const isValid = await bcrypt.compare(credentials.password, user.password);
    logger.info("Password valid", { valid: isValid });

    if (!isValid) return null;

    return {
      id: typeof user._id === "string" ? user._id : String(user._id),
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber,
      role: user.role,
      username: user.username,
      profileImage: user.profileImage,
    };
  } catch (error: unknown) {
    logger.error("Auth error:", { error });
    return null;
  }
}
type WalletUserResult<T> =
  | { ok: true; data: T }
  | { ok: false };

export async function generateUserWallet(
  userId: string
): Promise<WalletUserResult<string>> {
  try {
    if (!userId || !validateMongooseId({ userId })) {
      return { ok: false }
    }
    await connectDB(process.env.MONGODB_URI!);

    const user: IUser | null = await User.findOne({
      _id: userId,
    }).select("-password").lean().exec();
    if (!user) {
      logger.warn("No user found with this email");
      return { ok: false };
    }
    logger.info("User found", {
      user: user._id,
    });
    await Wallet.findOneAndUpdate(
      { userId },
      {
        $setOnInsert: {
          userId,
          balanceChange: 0,
          credits: 0,
          walletAddress: randomUUID(),
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    return {
      ok: true,
      data: "Wallet Created"
    };
  } catch (error: unknown) {
    logger.error("wallet creation error:", { error });
    return { ok: false };
  }
}
