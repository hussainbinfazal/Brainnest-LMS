import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import {
  authenticateUser,
  generateUserWallet,
} from "./utils/checkAuthenticationStatus";
import { JWT } from "next-auth/jwt";
import type { User as NextAuthUser, Account, Profile } from "next-auth";
import {
  AuthenticatedUser,
  connectDB,
  logger,
  User,
} from "@repo/shared/server";
import { IUser } from "@repo/shared/server";
import { generateUniqueUsername } from "./utils/generateRandomUsername";
import { getUserByIdWithCache } from "./lib/cachedHelpers/non-Admin-Cached/getCachedUser";
import mongoose from "mongoose";

type AuthUser = NextAuthUser;
export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    }),

    Credentials({
      credentials: {
        email: { type: "email" },
        password: { type: "password" },
      },
      async authorize(
        credentials: Partial<Record<string, unknown>>,
        request
      ): Promise<AuthUser | null> {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;
        const user = await authenticateUser({
          email,
          password,
        });

        if (!user || !user.id) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          username: user.username,
          phoneNumber: user.phoneNumber,
          profileImage: user.profileImage,
        };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,

  pages: {
    signIn: "/login",
    signOut: "/",
  },
  callbacks: {
    async signIn({
      user,
      account,
    }: {
      user: NextAuthUser;
      account?: Account | null;
      profile?: Profile | null;
    }): Promise<boolean> {
      if (account?.provider === "github" || account?.provider === "google") {
        try {
          await connectDB(process.env.MONGODB_URI!);
          let existingUser: IUser | null = await User.findOne({
            email: user.email,
          });

          if (!existingUser) {
            const userId = new mongoose.Types.ObjectId();
            const newUser = await User.findOneAndUpdate(
              { email: user.email },
              {
                $setOnInsert: {
                  _id: userId,
                  email: user.email,
                  name: user.name,
                  username: await generateUniqueUsername(user.name, user.email),
                  role: "student",
                  profileImage: user.image ?? "",
                  phoneNumber: user.phoneNumber ?? "",
                },
              },
              { upsert: true, returnDocument: "after" }
            );
            if (!newUser) {
              logger.error("OAuth user could not be created", {
                email: user.email,
              });
              return false;
            }

            existingUser = newUser;

            const walletResult = await generateUserWallet(
              newUser._id.toString()
            );
            if (!walletResult.ok) {
              logger.error("Wallet could not be created for OAuth user", {
                userId: newUser._id,
              });
              return false;
            }
          }

          if (!existingUser) {
            logger.error("OAuth user could not be loaded or created", {
              email: user.email,
            });
            return false;
          }

          // Add user data to the user object for JWT
          user.id = existingUser._id.toString();
          user.role = existingUser.role;
          user.phoneNumber = existingUser.phoneNumber;
          user.profileImage = existingUser.profileImage;
          user.name = existingUser.name;
          user.email = existingUser.email;
          user.username = existingUser.username;

          return true;
        } catch (error: unknown) {
          logger.error("Error in OAuth sign in:", { error });
          //Reject session if DB fails

          return false; // Allow sign in even if DB fails
        }
      }
      return true;
    },

    async jwt({
      token,
      user,
      trigger,
    }: {
      token: JWT;
      user?: NextAuthUser;
      trigger?: "signIn" | "signUp" | "update";
    }): Promise<JWT> {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.name = user.name;
        token.email = user.email;
        token.phoneNumber = user.phoneNumber;
        token.role = user.role;
        token.profileImage = user.profileImage as string;
      }
      if (trigger === "update" && token.id) {
        await connectDB(process.env.MONGODB_URI!);
        let updatedUser = await getUserByIdWithCache(token.id) ?? await User.findById(token.id)
          .select("name email role phoneNumber profileImage")
          .lean();
        if (updatedUser) {

          token.name = updatedUser.name;
          token.email = updatedUser.email;
          token.role = updatedUser.role;
          token.phoneNumber = updatedUser.phoneNumber;
          token.profileImage = updatedUser.profileImage as string;
          //Username is permanment you cannot change the username of the user, it is only created once up untill now in the current system
        }
      }
      return token;
    },
    async session({ session, token }: { session: any; token: JWT }) {
      session.user.id = token.id as string;
      session.user.name = token.name as string;
      session.user.email = token.email as string;
      session.user.phoneNumber = token.phoneNumber as string;
      session.user.role = token.role as string;
      session.user.profileImage = token.profileImage as string;
      session.user.cartId = token.cartId as string;
      session.user.username = token.username as string;

      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
});
