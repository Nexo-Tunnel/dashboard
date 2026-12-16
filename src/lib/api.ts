import type {
  AuditEntry,
  CreateTunnelInput,
  CreateTunnelResponse,
  Overview,
  RotateTokenResponse,
  Tunnel,
  UpdateTunnelInput,
  User,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor", 0);
  }
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Error ${response.status}`;
    throw new ApiError(message, response.status);
  }
  return data as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<User>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  changePassword: (current_password: string, new_password: string) =>
    request<{ ok: boolean }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ current_password, new_password }),
    }),
  me: () => request<User>("/me"),
  overview: () => request<Overview>("/overview"),
  tunnels: () => request<Tunnel[]>("/tunnels"),
  createTunnel: (input: CreateTunnelInput) =>
    request<CreateTunnelResponse>("/tunnels", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateTunnel: (id: string, input: UpdateTunnelInput) =>
    request<Tunnel>(`/tunnels/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  deleteTunnel: (id: string) =>
    request<{ ok: boolean }>(`/tunnels/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  rotateToken: (id: string) =>
    request<RotateTokenResponse>(
      `/tunnels/${encodeURIComponent(id)}/rotate-token`,
      { method: "POST" },
    ),
  audit: () => request<AuditEntry[]>("/audit"),
};
