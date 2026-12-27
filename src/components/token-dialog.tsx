"use client";

import { KeyRoundIcon, TriangleAlertIcon } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { agentCommand } from "@/lib/format";
import type { Protocol } from "@/lib/types";

type Props = {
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
  onClose: () => void;
};

export function TokenDialog({
  token,
  title,
  description,
  tunnelName,
  target,
  protocol,
  hostname,
  publicPort,
  agentImage,
  publicHost,
  onClose,
}: Props) {
  const command = agentCommand(token, agentImage, target);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90dvh] overflow-y-auto overflow-x-hidden">
        <DialogHeader>
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
            <KeyRoundIcon className="size-5" />
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Token de <span className="font-medium text-foreground">{tunnelName}</span>. {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2.5 rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2.5 text-sm text-amber-200">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
            <p>Guardalo ahora: no se vuelve a mostrar.</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Token
              </p>
              <span className="text-xs text-muted-foreground font-mono">
                TUNNEL_TOKEN
              </span>
            </div>
            <div className="flex min-w-0 items-start gap-2 rounded-lg border border-border bg-background/70 p-3">
              <code className="max-h-28 min-w-0 flex-1 overflow-auto font-mono text-xs leading-relaxed break-all text-foreground/90">
                {token}
              </code>
              <CopyButton value={token} label="Copiar token" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Agente
              </p>
              <CopyButton
                value={command}
                label="Copiar comando"
                variant="outline"
                size="sm"
                className="gap-1.5"
              />
            </div>
            <pre className="max-w-full overflow-x-auto rounded-lg border border-border bg-background/70 p-3 font-mono text-[11.5px] leading-relaxed text-foreground/85">
              {command}
            </pre>
            <p className="text-xs text-muted-foreground">
              Usá la misma red Docker que el servicio. El agente solo se conecta a{" "}
              <span className="font-mono">{target}</span>: si cambiás el destino,
              actualizá <span className="font-mono">NEXO_ALLOWED_TARGETS</span>.
            </p>
          </div>

          {protocol === "http" ? (
            <div className="rounded-lg border border-border bg-secondary/50 px-3 py-2.5 text-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                DNS-only
              </p>
              <p className="mt-1 leading-relaxed text-foreground/90">
                Registro A:{" "}
                <span className="font-mono text-foreground">{hostname}</span>
                {publicHost ? (
                  <>
                    {" "}→{" "}
                    <span className="font-mono text-foreground">{publicHost}</span>
                  </>
                ) : null}
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-secondary/50 px-3 py-2.5 text-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Conexión pública · {protocol.toUpperCase()}
              </p>
              <p className="mt-1 leading-relaxed text-foreground/90">
                Conectate a{" "}
                <span className="font-mono text-foreground">
                  {publicHost ?? "IP_VPS"}:{publicPort}
                </span>
                . Puerto habilitado en el firewall de la VPS.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" onClick={onClose}>
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
