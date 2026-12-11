import { userStore } from "./localStore";

async function hashLocalPassword(email, password) {
  const input = `${email.toLowerCase().trim()}:${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function toAuthUser(u) {
  if (!u) return null;
  const meta = u.user_metadata || u.meta || {};
  return {
    id: u.id,
    email: u.email || "",
    displayName: meta.display_name || u.displayName || u.email?.split("@")[0] || "Learner",
    avatarUrl: meta.avatar_url || u.avatarUrl || null,
    accountType: meta.account_type || u.accountType || "learner",
    schoolId: meta.school_id || u.schoolId || null,
    username: meta.username || meta.auth_username || u.username || null
  };
}

const cachedUser = userStore.getSession();
let state = {
  user: cachedUser ? toAuthUser(cachedUser) : null,
  isLoading: false,
  error: null
};

let subscribers = [];

function notify() {
  const current = getAuthState();
  subscribers.forEach((cb) => {
    try {
      cb(current);
    } catch (e) {
      console.error("[auth] subscriber callback error:", e);
    }
  });
}

export function getAuthState() {
  return { ...state };
}

export function onAuthChange(cb) {
  subscribers.push(cb);
  cb(getAuthState());
  return () => {
    subscribers = subscribers.filter((c) => c !== cb);
  };
}

export async function signIn(email, password) {
  state = { ...state, isLoading: true, error: null };
  notify();
  if (!email || !password) {
    const msg = "Email and password required";
    state = { ...state, isLoading: false, error: msg };
    notify();
    throw new Error(msg);
  }

  try {
    const localUser = userStore.getByEmail(email);
    const pwHash = await hashLocalPassword(email, password);
    if (!localUser || !localUser.passwordHash || localUser.passwordHash !== pwHash) {
      throw new Error("Invalid email or password");
    }
    const authUser = toAuthUser(localUser);
    state = { user: authUser, isLoading: false, error: null };
    userStore.setSession(authUser);
    notify();
    return authUser;
  } catch (err) {
    state = { ...state, isLoading: false, error: err.message || "Sign in failed" };
    notify();
    throw err;
  } finally {
    if (state.isLoading) {
      state = { ...state, isLoading: false };
      notify();
    }
  }
}

export async function signUp(email, password, displayName, opts = {}) {
  state = { ...state, isLoading: true, error: null };
  notify();
  if (!email || !password || !displayName) {
    const msg = "All fields required";
    state = { ...state, isLoading: false, error: msg };
    notify();
    throw new Error(msg);
  }
  if (password.length < 6) {
    const msg = "Password must be at least 6 characters";
    state = { ...state, isLoading: false, error: msg };
    notify();
    throw new Error(msg);
  }

  try {
    const existing = userStore.getByEmail(email);
    if (existing) {
      throw new Error("An account with this email already exists on this device");
    }
    const passwordHash = await hashLocalPassword(email, password);
    const localUser = {
      id: "local-" + Date.now(),
      email: email.trim(),
      displayName,
      accountType: opts.accountType || "learner",
      schoolId: opts.schoolId || null,
      username: opts.username ? opts.username.toLowerCase().trim() : null,
      passwordHash,
      created_at: new Date().toISOString()
    };
    userStore.save(localUser);
    const authUser = toAuthUser(localUser);
    userStore.setSession(authUser);
    state = { user: authUser, isLoading: false, error: null };
    notify();
    return { user: authUser, session: { access_token: "local-session" } };
  } catch (err) {
    state = { ...state, isLoading: false, error: err.message || "Sign up failed" };
    notify();
    throw err;
  } finally {
    if (state.isLoading) {
      state = { ...state, isLoading: false };
      notify();
    }
  }
}

export function signOut() {
  userStore.setSession(null);
  state = { user: null, isLoading: false, error: null };
  notify();
}

export async function updateAccountMeta(data) {
  const current = state.user || userStore.getSession();
  if (current) {
    const updated = {
      ...current,
      displayName: data.display_name || data.name || current.displayName,
      accountType: data.account_type || current.accountType,
      schoolId: data.school_id !== undefined ? data.school_id : current.schoolId,
      username: data.username || data.teacher_username || current.username
    };
    userStore.save(updated);
    userStore.setSession(updated);
    state = { user: toAuthUser(updated), isLoading: false, error: null };
    notify();
    return state.user;
  }
  return null;
}

export async function resendConfirmation() {
  return;
}
