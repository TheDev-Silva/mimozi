import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"
).replace(/\/+$/, "");

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID,
      clientSecret:
        process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      id: "quick-register",
      name: "Cadastro Rápido",
      credentials: {
        name: { label: "Nome", type: "text" },
        email: { label: "E-mail", type: "email" },
        phone: { label: "WhatsApp", type: "text" },
        addressJson: { label: "Endereço JSON", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.name || !credentials?.email) return null;

        let parsedAddress: Record<string, any> = {};
        if (credentials.addressJson) {
          try {
            parsedAddress = JSON.parse(String(credentials.addressJson));
          } catch {
            parsedAddress = {};
          }
        }

        try {
          const res = await fetch(`${API_URL}/auth/quick-register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: String(credentials.name).trim(),
              email: String(credentials.email).trim().toLowerCase(),
              phone: credentials.phone
                ? String(credentials.phone).trim()
                : undefined,
              ...parsedAddress,
            }),
          });

          if (!res.ok) {
            console.error("Falha no /auth/quick-register:", res.status);
            return null;
          }

          const data = await res.json();
          const backendUser = data.user ?? data;

          if (!backendUser?.email) return null;

          return {
            id: String(backendUser.id),
            name: backendUser.name ?? String(credentials.name).trim(),
            email: backendUser.email,
            image: backendUser.avatarUrl ?? null,
            role: backendUser.role ?? "CUSTOMER",
            backendToken: data.token ?? null,
          };
        } catch (err) {
          console.error("Erro ao conectar com /auth/quick-register:", err);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && account?.id_token) {
        try {
          const res = await fetch(`${API_URL}/auth/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken: account.id_token }),
          });

          if (res.ok) {
            const data = await res.json();
            if (data?.token) {
              (user as any).backendToken = data.token;
            }
            if (data?.user?.id) {
              user.id = String(data.user.id);
            }
            if (data?.user?.role) {
              (user as any).role = data.user.role;
            }
            if (data?.user?.avatarUrl) {
              user.image = data.user.avatarUrl;
            }
          } else {
            console.error("Falha no /auth/google:", res.status);
          }
        } catch (err) {
          console.error("Erro ao sincronizar login Google no backend:", err);
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id ?? token.sub;
        if ((user as any).backendToken) {
          token.backendToken = (user as any).backendToken;
        }
        if ((user as any).role) {
          token.role = (user as any).role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = String(token.id ?? token.sub);
        (session.user as any).role = token.role ?? "CUSTOMER";
      }
      if (token?.backendToken) {
        (session as any).backendToken = token.backendToken;
      }
      return session;
    },
  },
});
