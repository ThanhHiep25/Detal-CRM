export const DEMO_MODE = true;

export const DEMO_USER = {
  username: "Admin Demo",
  email: "demo@nhakhoa.local",
  role: "ROLE_ADMIN",
  avatar_url: "/images/default-avatar.jpg",
};

export function ensureDemoUser(): void {
  if (!DEMO_MODE || typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem("user");
    if (!raw) {
      localStorage.setItem("user", JSON.stringify(DEMO_USER));
    }
  } catch {
    // ignore storage errors
  }
}
