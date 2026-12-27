"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ActivityIcon,
  GlobeIcon,
  KeyRoundIcon,
  Loader2Icon,
  LogOutIcon,
  PlusIcon,
  RadioIcon,
  ServerIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ChangePasswordDialog } from "@/components/change-password-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Logo } from "@/components/logo";
import { StatusDot } from "@/components/status-dot";
import { TokenDialog } from "@/components/token-dialog";
import { TunnelCard } from "@/components/tunnel-card";
import {
  TunnelFormDialog,
  type TunnelFormValues,
} from "@/components/tunnel-form-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError } from "@/lib/api";
import { formatBytes, formatRelative, formatUptime } from "@/lib/format";
import type { Overview, Protocol, Tunnel, User } from "@/lib/types";
import { cn } from "@/lib/utils";

type TokenDialogState = {
  token: string;
  title: string;
  description: string;
  tunnelName: string;
  target: string;
  protocol: Protocol;
  hostname: string | null;
  publicPort: number | null;
  agentImage: string;
  publicHost?: string | null;
};

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  icon: React.ReactNode;
  accent?: string;
};

function StatCard({ label, value, hint, icon, accent }: StatCardProps) {
  return (
    <Card size="sm" className="gap-3">
      <CardContent className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-lg bg-secondary text-muted-foreground ring-1 ring-border",
              accent,
            )}
          >
            {icon}
          </span>
        </div>
        <p className="font-mono text-2xl font-semibold tracking-tight">
          {value}
        </p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTunnel, setEditTunnel] = useState<Tunnel | null>(null);
  const [deleteTunnel, setDeleteTunnel] = useState<Tunnel | null>(null);
  const [tokenDialog, setTokenDialog] = useState<TokenDialogState | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Algo salió mal");
    },
    [router],
  );

  const refresh = useCallback(async () => {
    try {
      const data = await api.overview();
      setOverview(data);
    } catch (err) {
      handleError(err);
    }
  }, [handleError]);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((me) => {
        if (!active) return;
        setUser(me);
      })
      .catch(() => {
        if (active) router.replace("/login");
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api
      .overview()
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((err) => {
        if (active) handleError(err);
      });

    const source = new EventSource("/api/events");
    const onOverview = (event: MessageEvent<string>) => {
      try {
        setOverview(JSON.parse(event.data) as Overview);
      } catch {
        // ignore malformed event; next snapshot will replace it
      }
    };
    source.addEventListener("overview", onOverview as EventListener);
    return () => {
      active = false;
      source.removeEventListener("overview", onOverview as EventListener);
      source.close();
    };
  }, [user, handleError]);

  async function handleCreate(values: TunnelFormValues): Promise<boolean> {
    try {
      const res = await api.createTunnel(values);
      setTokenDialog({
        token: res.token,
        title: "Túnel creado",
        description: "Copiá el token y corré el agente.",
        tunnelName: res.tunnel.name,
        target: `${res.tunnel.target_host}:${res.tunnel.target_port}`,
        protocol: res.tunnel.protocol,
        hostname: res.tunnel.hostname,
        publicPort: res.tunnel.public_port,
        agentImage: res.agent_image,
        publicHost: res.public_host,
      });
      await refresh();
      return true;
    } catch (err) {
      handleError(err);
      return false;
    }
  }

  async function handleEdit(values: TunnelFormValues): Promise<boolean> {
    if (!editTunnel) return false;
    try {
      await api.updateTunnel(editTunnel.id, values);
      toast.success("Túnel actualizado");
      await refresh();
      return true;
    } catch (err) {
      handleError(err);
      return false;
    }
  }

  async function handleToggle(tunnel: Tunnel) {
    setBusyId(tunnel.id);
    try {
      await api.updateTunnel(tunnel.id, { enabled: !tunnel.enabled });
      toast.success(
        tunnel.enabled ? "Túnel deshabilitado" : "Túnel habilitado",
      );
      await refresh();
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRotate(tunnel: Tunnel) {
    setBusyId(tunnel.id);
    try {
      const res = await api.rotateToken(tunnel.id);
      setTokenDialog({
        token: res.token,
        title: "Token rotado",
        description: "El token anterior ya no funciona.",
        tunnelName: tunnel.name,
        target: `${tunnel.target_host}:${tunnel.target_port}`,
        protocol: tunnel.protocol,
        hostname: tunnel.hostname,
        publicPort: tunnel.public_port,
        agentImage: res.agent_image,
        publicHost: overview?.edge.public_host,
      });
      await refresh();
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTunnel) return;
    setDeleting(true);
    try {
      await api.deleteTunnel(deleteTunnel.id);
      toast.success("Túnel eliminado");
      setDeleteTunnel(null);
      await refresh();
    } catch (err) {
      handleError(err);
    } finally {
      setDeleting(false);
    }
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // ignore: clear local state regardless
    }
    router.replace("/login");
  }

  if (checking || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" />
          Cargando panel…
        </div>
      </div>
    );
  }

  const edge = overview?.edge;
  const totals = overview?.totals;
  const tunnels = overview?.tunnels ?? [];
  const edgeOnline = Boolean(edge?.online);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
                edgeOnline
                  ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                  : "border-rose-400/25 bg-rose-400/10 text-rose-300",
              )}
            >
              <StatusDot tone={edgeOnline ? "online" : "offline"} />
              Edge {edgeOnline ? "en línea" : "sin conexión"}
            </span>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-sm text-muted-foreground">
                {user.username}
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setPasswordOpen(true)}
              title="Cambiar contraseña"
              aria-label="Cambiar contraseña"
            >
              <KeyRoundIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOutIcon />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-semibold tracking-tight">
              Túneles
            </h1>
            <p className="text-sm text-muted-foreground">
              Servicios internos publicados en tu edge.
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            onClick={() => setCreateOpen(true)}
            className="w-fit"
          >
            <PlusIcon />
            Nuevo túnel
          </Button>
        </div>

        {edge && !edgeOnline && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-medium">El edge no está respondiendo</p>
              {edge.last_error ? (
                <p className="text-xs break-all text-rose-200/80">
                  {edge.last_error}
                </p>
              ) : null}
            </div>
          </div>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Túneles"
            value={String(totals?.tunnels ?? 0)}
            hint={`${totals?.online ?? 0} con agente conectado`}
            icon={<RadioIcon className="size-4" />}
          />
          <StatCard
            label="Edge"
            value={edgeOnline ? "En línea" : "Offline"}
            hint={
              edgeOnline
                ? `v${edge?.version ?? "?"} · ${formatUptime(edge?.uptime_s ?? null)} activo`
                : edge?.public_host
                  ? `Último host: ${edge.public_host}`
                  : "Sin conexión con la VPS"
            }
            icon={<ServerIcon className="size-4" />}
            accent={
              edgeOnline
                ? "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20"
                : "bg-rose-400/10 text-rose-300 ring-rose-400/20"
            }
          />
          <StatCard
            label="Conexiones activas"
            value={String(totals?.connections ?? 0)}
            hint="Ahora"
            icon={<ActivityIcon className="size-4" />}
          />
          <StatCard
            label="Tráfico del edge"
            value={formatBytes((totals?.bytes_tx ?? 0) + (totals?.bytes_rx ?? 0))}
            hint={`↑ ${formatBytes(totals?.bytes_tx ?? 0)} · ↓ ${formatBytes(totals?.bytes_rx ?? 0)}`}
            icon={<GlobeIcon className="size-4" />}
          />
        </div>

        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-medium tracking-tight">
              Servicios publicados
            </h2>
            {tunnels.length > 0 && (
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs text-muted-foreground">
                {edge?.public_host ?? "IP_VPS"} ·{" "}
                {formatRelative(edge?.last_sync_at ?? null)}
              </span>
            )}
          </div>

          {!overview ? (
            <div className="grid gap-3">
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
          ) : tunnels.length === 0 ? (
            <Card className="items-center border-dashed py-12">
              <CardContent className="flex max-w-md flex-col items-center gap-3 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                  <RadioIcon className="size-6" />
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-medium">
                    Todavía no hay túneles
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Creá un túnel para empezar.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="mt-1"
                >
                  <PlusIcon />
                  Crear túnel
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {tunnels.map((tunnel) => (
                <TunnelCard
                  key={tunnel.id}
                  tunnel={tunnel}
                  publicHost={edge?.public_host ?? null}
                  busy={busyId === tunnel.id}
                  onEdit={setEditTunnel}
                  onRotate={handleRotate}
                  onToggle={handleToggle}
                  onDelete={setDeleteTunnel}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <span>Nexo</span>
          <span className="font-mono">
            {edge?.agent_addr ? `edge ${edge.agent_addr}` : "edge sin datos"}
          </span>
        </div>
      </footer>

      {createOpen && (
        <TunnelFormDialog
          key="create"
          mode="create"
          onOpenChange={setCreateOpen}
          onSubmit={handleCreate}
        />
      )}
      {editTunnel && (
        <TunnelFormDialog
          key={editTunnel.id}
          mode="edit"
          initial={editTunnel}
          onOpenChange={(open) => !open && setEditTunnel(null)}
          onSubmit={handleEdit}
        />
      )}
      {deleteTunnel && (
        <ConfirmDialog
          title="Eliminar túnel"
          description={
            <>
              Se elimina{" "}
              <span className="font-medium text-foreground">
                {deleteTunnel.name}
              </span>{" "}
              y se revoca su token. No se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          destructive
          loading={deleting}
          onOpenChange={(open) => !open && setDeleteTunnel(null)}
          onConfirm={handleDelete}
        />
      )}
      {tokenDialog && (
        <TokenDialog
          {...tokenDialog}
          onClose={() => setTokenDialog(null)}
        />
      )}
      {passwordOpen && (
        <ChangePasswordDialog onOpenChange={setPasswordOpen} />
      )}
    </div>
  );
}
