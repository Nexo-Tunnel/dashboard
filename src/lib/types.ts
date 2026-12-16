export type User = {
  id: string;
  username: string;
};

export type Protocol = "http" | "tcp" | "udp";

export type TunnelStatus = {
  online: boolean;
  connected_since: number | null;
  connections: number;
  bytes_tx: number;
  bytes_rx: number;
  bind_error: string | null;
};

export type Tunnel = {
  id: string;
  name: string;
  protocol: Protocol;
  hostname: string | null;
  public_port: number | null;
  target_host: string;
  target_port: number;
  enabled: boolean;
  created_at: number;
  updated_at: number;
  status: TunnelStatus;
};

export type EdgeView = {
  online: boolean;
  version: string | null;
  uptime_s: number | null;
  last_sync_at: number | null;
  last_error: string | null;
  agent_addr: string | null;
  public_host: string | null;
};

export type Totals = {
  tunnels: number;
  online: number;
  connections: number;
  bytes_tx: number;
  bytes_rx: number;
};

export type Overview = {
  edge: EdgeView;
  tunnels: Tunnel[];
  totals: Totals;
  agent_image: string;
};

export type CreateTunnelInput = {
  name: string;
  protocol: Protocol;
  hostname?: string;
  public_port?: number;
  target_host: string;
  target_port: number;
};

export type UpdateTunnelInput = {
  name?: string;
  hostname?: string;
  public_port?: number;
  target_host?: string;
  target_port?: number;
  enabled?: boolean;
};

export type CreateTunnelResponse = {
  tunnel: Tunnel;
  token: string;
  agent_image: string;
  public_host: string;
};

export type RotateTokenResponse = {
  token: string;
  agent_image: string;
};

export type AuditEntry = {
  id: number;
  at: number;
  action: string;
  detail: string;
};
