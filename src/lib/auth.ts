import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import { demoEnabled, demoUser } from "./demo";

if (!process.env.NEXTAUTH_SECRET) {
  console.warn(
    "[auth] NEXTAUTH_SECRET is not set — login sessions will not work in production"
  );
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) return null;

          const user = await prisma.user.findUnique({
            where: { email: credentials.email.toLowerCase() },
            include: {
              studentProfile: true,
              organization: true,
              memberships: { take: 1 },
            },
          });

          if (!user) return null;

          // status may be missing on very old rows — treat null/undefined as ACTIVE
          const status = (user as { status?: string }).status || "ACTIVE";
          if (status === "SUSPENDED" || status === "DEACTIVATED") return null;

          const isValid = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          );
          if (!isValid) return null;

          const orgId =
            user.organization?.id ||
            user.memberships[0]?.organizationId ||
            undefined;

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            studentProfileId: user.studentProfile?.id,
            organizationId: orgId,
          };
        } catch (error) {
          console.error(
            "[auth] authorize failed",
            error instanceof Error ? error.message.slice(0, 300) : "unknown"
          );
          return null;
        }
      },
    }),
    // "Try the demo": signs straight into a sandbox account, no password
    CredentialsProvider({
      id: "demo",
      name: "demo",
      credentials: { role: { label: "Role", type: "text" } },
      async authorize(credentials) {
        if (!demoEnabled()) return null;
        try {
          const role = credentials?.role === "organization" ? "organization" : "student";
          const user = await demoUser(role);
          if (!user) return null;
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            studentProfileId: user.studentProfile?.id,
            organizationId: user.organization?.id,
          };
        } catch (error) {
          console.error("[auth] demo sign-in failed", error instanceof Error ? error.message.slice(0, 300) : "unknown");
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role || "STUDENT";
        token.studentProfileId = (user as { studentProfileId?: string })
          .studentProfileId;
        token.organizationId = (user as { organizationId?: string })
          .organizationId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { studentProfileId?: string }).studentProfileId =
          token.studentProfileId as string | undefined;
        (session.user as { organizationId?: string }).organizationId =
          token.organizationId as string | undefined;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
};
