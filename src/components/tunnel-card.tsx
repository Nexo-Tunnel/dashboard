"use client";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  ClockIcon,
  GlobeIcon,
  PencilIcon,
  PowerIcon,
  RefreshCwIcon,
  ServerIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { StatusDot, type StatusTone } from "@/components/status-dot";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatBytes, formatRelative } from "@/lib/format";
import type { Protocol, Tunnel } from "@/lib/types";
import { cn } from "@/lib/utils";

function tunnelTone(tunnel: Tunnel): StatusTone {
  if (!tunnel.enabled) return "disabled";
  return tunnel.status.online ? "online" : "offline";
}

function toneLabel(tone: StatusTone): string {
  if (tone === "online") return "Conectado";
  if (tone === "disabled") return "Deshabilitado";
  return "Desconectado";
}

function protocolLabel(protocol: Protocol): string {
  if (protocol === "http") return "Dominio";
  if (protocol === "tcp") return "Puerto TCP";
  return "Puerto UDP";
}

const toneBadge: Record<StatusTone, string> = {
  online: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  offline: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  disabled: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
};

type Props = {
  tunnel: Tunnel;
  publicHost: string | null;
  busy: boolean;
  onEdit: (tunnel: Tunnel) => void;
  onRotate: (tunnel: Tunnel) => void;
  onToggle: (tunnel: Tunnel) => void;
  onDelete: (tunnel: Tunnel) => void;
};

export function TunnelCard({
  tunnel,
  publicHost,
  busy,
  onEdit,
  onRotate,
  onToggle,
  onDelete,
}: Props) {
  const tone = tunnelTone(tunnel);
  const isHttp = tunnel.protocol === "http";
  const publicHostname = tunnel.hostname ?? "";
  const publicUrl = `https://${publicHostname}`;
  const rawEndpoint = `${publicHost ?? "IP_VPS"}:${tunnel.public_port ?? "?"}`;
  const totalBytes = tunnel.status.bytes_tx + tunnel.status.bytes_rx;

  return (
    <Card className="transition-colors hover:ring-foreground/20">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusDot tone={tone} />
              <h3
                className={cn(
                  "truncate text-base font-medium",
                  tone === "disabled" && "text-muted-foreground",
                )}
              >
                {tunnel.name}
              </h3>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                  toneBadge[tone],
                )}
              >
                {toneLabel(tone)}
              </span>
              <span className="inline-flex items-center rounded-full border border-border bg-secondary/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {protocolLabel(tunnel.protocol)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {tone === "online" && tunnel.status.connected_since
                ? `Agente conectado ${formatRelative(tunnel.status.connected_since)}`
                : tone === "disabled"
                  ? "El ruteo público está apagado"
                  : "Esperando conexión del agente"}
            </p>
          </div>

          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title={tunnel.enabled ? "Deshabilitar" : "Habilitar"}
              aria-label={tunnel.enabled ? "Deshabilitar túnel" : "Habilitar túnel"}
              onClick={() => onToggle(tunnel)}
              disabled={busy}
            >
              <PowerIcon className={cn(tunnel.enabled && "text-emerald-300")} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Editar"
              aria-label="Editar túnel"
              onClick={() => onEdit(tunnel)}
              disabled={busy}
            >
              <PencilIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Rotar token"
              aria-label="Rotar token"
              onClick={() => onRotate(tunnel)}
              disabled={busy}
            >
              <RefreshCwIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Eliminar"
              aria-label="Eliminar túnel"
              onClick={() => onDelete(tunnel)}
              disabled={busy}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-border/80 bg-background/50 px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <GlobeIcon className="size-3.5" />
              Público
            </div>
            {isHttp ? (
              <>
                <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2">
                  <code
                    className={cn(
                      "truncate font-mono text-sm",
                      tone === "disabled" ? "text-muted-foreground" : "text-foreground",
                    )}
                    title={publicUrl}
                  >
                    {publicHostname}
                  </code>
                  <CopyButton value={publicUrl} label="Copiar URL pública" />
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  HTTPS :443 / HTTP :80 →{" "}
                  <span className="font-mono">{publicHost ?? "IP_VPS"}</span>
                </p>
              </>
            ) : (
              <>
                <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2">
                  <code
                    className={cn(
                      "truncate font-mono text-sm",
                      tone === "disabled" ? "text-muted-foreground" : "text-foreground",
                    )}
                    title={`${tunnel.protocol}://${rawEndpoint}`}
                  >
                    {rawEndpoint}
                  </code>
                  <CopyButton value={rawEndpoint} label="Copiar dirección pública" />
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Puerto {tunnel.protocol.toUpperCase()} público ·{" "}
                  <span className="font-mono">{tunnel.public_port}</span>
                </p>
              </>
            )}
          </div>

          <div className="min-w-0 rounded-lg border border-border/80 bg-background/50 px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <ServerIcon className="size-3.5" />
              Destino
            </div>
            <code
              className="mt-1.5 block truncate font-mono text-sm text-foreground"
              title={`${tunnel.target_host}:${tunnel.target_port}`}
            >
              {tunnel.target_host}:{tunnel.target_port}
            </code>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="relative flex size-1.5 rounded-full bg-primary" />
            {tunnel.status.connections}{" "}
            {tunnel.status.connections === 1 ? "conexión activa" : "conexiones activas"}
          </span>
          <span
            className="inline-flex items-center gap-1.5"
            title="Tráfico desde el inicio del edge"
          >
            <ArrowUpIcon className="size-3.5 text-emerald-400/80" />
            {formatBytes(tunnel.status.bytes_tx)}
            <ArrowDownIcon className="ml-1 size-3.5 text-sky-400/80" />
            {formatBytes(tunnel.status.bytes_rx)}
          </span>
          <span
            className="inline-flex items-center gap-1.5"
            title="Total transferido en esta sesión del edge"
          >
            {formatBytes(totalBytes)} en total
          </span>
          {tunnel.status.connected_since && tone === "online" && (
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-3.5" />
              desde {formatRelative(tunnel.status.connected_since)}
            </span>
          )}
        </div>

        {tunnel.status.bind_error && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
            <span>
              No se pudo abrir el puerto público:{" "}
              <span className="font-mono">{tunnel.status.bind_error}</span>
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
