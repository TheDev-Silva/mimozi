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

    // 1. Provider de LOGIN (E-mail e Senha)
    Credentials({
      id: "credentials",
      name: "E-mail e Senha",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        try {
          const res = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: String(credentials.email).trim().toLowerCase(),
              password: String(credentials.password),
            }),
          });

          const data = await res.json().catch(() => ({}));

          if (!res.ok) {
            console.error("Falha no /auth/login:", res.status, data);
            return null;
          }

          const backendUser = data.user ?? data;
          if (!backendUser?.email) return null;

          return {
            id: String(backendUser.id),
            name: backendUser.name ?? backendUser.email,
            email: backendUser.email,
            image: backendUser.avatarUrl ?? null,
            role: backendUser.role ?? "CUSTOMER",
            backendToken: data.token ?? null,
          };
        } catch (err) {
          console.error("Erro ao conectar com /auth/login:", err);
          return null;
        }
      },
    }),

    // 2. Provider de CADASTRO RÁPIDO / CRIAR CONTA
    Credentials({
      id: "quick-register",
      name: "Cadastro Rápido",
      credentials: {
        name: { label: "Nome", type: "text" },
        email: { label: "E-mail", type: "email" },
        phone: { label: "WhatsApp", type: "text" },
        password: { label: "Senha", type: "password" },
        addressJson: { label: "Endereço JSON", type: "text" },
      },
      async authorize(credentials) {
        const targetUrl = `${API_URL}/auth/quick-register`;
        const payload = {
          name: credentials?.name ? String(credentials.name).trim() : "",
          email: credentials?.email
            ? String(credentials.email).trim().toLowerCase()
            : "",
          password: credentials?.password ? String(credentials.password) : "",
          phone: credentials?.phone
            ? String(credentials.phone).trim()
            : undefined,
        };

        console.error("[AUTH][quick-register][REQ]", {
          targetUrl,
          hasName: Boolean(payload.name),
          hasEmail: Boolean(payload.email),
          passwordLen: payload.password.length,
          phone: payload.phone,
        });

        if (!payload.name || !payload.email || !payload.password) {
          console.error("[AUTH][quick-register][ABORT] Campos faltando");
          return null;
        }

        try {
          const res = await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

          const rawText = await res.text();
          let data: any = null;
          try {
            data = JSON.parse(rawText);
          } catch {
            data = rawText;
          }

          console.error("[AUTH][quick-register][RES]", {
            status: res.status,
            ok: res.ok,
            headers: Object.fromEntries(res.headers.entries()),
            data,
          });

          if (!res.ok) return null;

          const backendUser = data?.user ?? data;
          if (!backendUser?.email || !backendUser?.id) {
            console.error("[AUTH][quick-register][SHAPE_ERROR]", backendUser);
            return null;
          }

          return {
            id: String(backendUser.id),
            name: backendUser.name ?? payload.name,
            email: backendUser.email,
            image: backendUser.avatarUrl ?? null,
            role: backendUser.role ?? "CUSTOMER",
            backendToken: data?.token ?? null,
          };
        } catch (err) {
          console.error("[AUTH][quick-register][FETCH_THROW]", err);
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
