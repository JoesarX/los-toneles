import { effectivePermissions, type PermissionKey } from "@/lib/permissions";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { NextAuthOptions, User, getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "./connect";

declare module "next-auth" {
    interface Session {
        user: User & {
            isAdmin: boolean;
            role: string;
            permissions: PermissionKey[];
            isBlocked: boolean;
        };
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        isAdmin: boolean;
        role: string;
        permissions: PermissionKey[];
        isBlocked: boolean;
    }
}

export const authOptions: NextAuthOptions = {
    adapter: PrismaAdapter(prisma),
    session: {
        strategy: "jwt",
    },
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_ID as string,
            clientSecret: process.env.GOOGLE_SECRET as string,
        }),
    ],
    callbacks: {
        // Blocked (troll) accounts cannot sign in at all, so they cannot
        // place orders or comment. Best-effort here: the jwt callback and
        // the POST handlers re-check on every request.
        async signIn({ user }) {
            if (!user.email) return true;
            try {
                const userInDb = await prisma.user.findUnique({
                    where: { email: user.email },
                    select: { isBlocked: true },
                });
                return !userInDb?.isBlocked;
            } catch {
                return true;
            }
        },
        async session({ token, session }) {
            if (token) {
                session.user.isAdmin = token.isAdmin;
                session.user.role = token.role;
                session.user.permissions = token.permissions;
                session.user.isBlocked = token.isBlocked;
            }
            return session;
        },
        async jwt({ token }) {
            if (!token.email) {
                token.isAdmin = false;
                token.role = "customer";
                token.permissions = [];
                token.isBlocked = false;
                return token;
            }
            const userInDb = await prisma.user.findUnique({
                where: {
                    email: token.email,
                },
            });
            const permissions = effectivePermissions(userInDb);
            const isBlocked = userInDb?.isBlocked ?? false;
            token.role = userInDb?.role ?? "customer";
            token.permissions = permissions;
            token.isBlocked = isBlocked;
            // isAdmin = "may enter the panel": any permission, not blocked.
            token.isAdmin = !isBlocked && permissions.length > 0;
            return token;
        }
    }
}

export function isAdmin(user: User & { isAdmin: boolean }): boolean {
    return user?.isAdmin === true;
}

/** Permission check against a session user (see src/lib/permissions.ts). */
export { hasPermission } from "@/lib/permissions";

export const getAuthSession = () => getServerSession(authOptions);