import NextAuth from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      phone: string
      email: string
      businessName: string
      businessType: string
      category?: string
    }
  }

  interface User {
    id: string
    phone: string
    email: string
    businessName: string
    businessType: string
    category?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    phone: string
    businessName: string
    businessType: string
    category?: string
  }
}
