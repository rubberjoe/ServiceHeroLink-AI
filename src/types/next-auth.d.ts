import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: "STUDENT" | "ORGANIZATION" | "ADMIN";
      studentProfileId?: string;
      organizationId?: string;
    };
  }

  interface User {
    id: string;
    role: string;
    studentProfileId?: string;
    organizationId?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    studentProfileId?: string;
    organizationId?: string;
  }
}
