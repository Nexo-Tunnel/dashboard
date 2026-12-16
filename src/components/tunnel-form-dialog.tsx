"use client";

import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Protocol, Tunnel } from "@/lib/types";
import { cn } from "@/lib/utils";

export type TunnelFormValues = {
  name: string;
  protocol: Protocol;
  hostname?: string;
  public_port?: number;
  target_host: string;
  target_port: number;
};

type Props = {
  mode: "create" | "edit";
  initial?: Tunnel;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: TunnelFormValues) => Promise<boolean>;
};

const protocolOptions: { value: Protocol; label: string; hint: string }[] = [
  { value: "http", label: "Dominio", hint: "HTTP/HTTPS por Host o SNI" },
  { value: "tcp", label: "Puerto TCP", hint: "Cualquier servicio TCP" },
  { value: "udp", label: "Puerto UDP", hint: "Cualquier servicio UDP" },
];

function protocolLabel(protocol: Protocol): string {
  return protocolOptions.find((item) => item.value === protocol)?.label ?? protocol;
}

export function TunnelFormDialog({
  mode,
  initial,
  onOpenChange,
  onSubmit,
}: Props) {
  const [protocol, setProtocol] = useState<Protocol>(initial?.protocol ?? "http");
  const [name, setName] = useState(initial?.name ?? "");
  const [hostname, setHostname] = useState(initial?.hostname ?? "");
  const [publicPort, setPublicPort] = useState(
    initial?.public_port ? String(initial.public_port) : "",
  );
  const [targetHost, setTargetHost] = useState(initial?.target_host ?? "");
  const [targetPort, setTargetPort] = useState(
    initial ? String(initial.target_port) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isHttp = protocol === "http";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);
    const trimmedName = name.trim();
    const trimmedHostname = hostname.trim().toLowerCase().replace(/\.$/, "");
    const parsedPublicPort = Number(publicPort);
    const trimmedHost = targetHost.trim();
    const port = Number(targetPort);

    if (!trimmedName) {
      setError("Poné un nombre para el túnel.");
      return;
    }
    if (isHttp) {
      if (
        !trimmedHostname.includes(".") ||
        !/^[a-z0-9.-]+$/.test(trimmedHostname) ||
        trimmedHostname.includes("..")
      ) {
        setError(
          "Dominio público inválido: usá un nombre completo, por ejemplo app.midominio.com.",
        );
        return;
      }
    } else if (
      publicPort.trim() !== "" &&
      (!Number.isInteger(parsedPublicPort) ||
        parsedPublicPort < 1 ||
        parsedPublicPort > 65535)
    ) {
      setError(
        "Puerto público inválido: usá un número entre 1 y 65535 (por ejemplo 1883) o dejalo vacío para uno aleatorio.",
      );
      return;
    }
    if (!trimmedHost || trimmedHost.includes("://") || /\s/.test(trimmedHost)) {
      setError("Host destino inválido: sin http://, rutas ni espacios.");
      return;
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      setError("Puerto destino inválido: usá un número entre 1 y 65535.");
      return;
    }

    setLoading(true);
    const ok = await onSubmit({
      name: trimmedName,
      protocol,
      hostname: isHttp ? trimmedHostname : undefined,
      public_port:
        isHttp || publicPort.trim() === "" ? undefined : parsedPublicPort,
      target_host: trimmedHost,
      target_port: port,
    });
    setLoading(false);
    if (ok) onOpenChange(false);
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "Nuevo túnel" : "Editar túnel"}
            </DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Configurá el servicio a publicar."
                : "Actualizá el túnel."}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 space-y-4">
            {mode === "create" ? (
              <div className="space-y-2">
                <Label>Tipo de túnel</Label>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-background/50 p-1">
                  {protocolOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setProtocol(option.value);
                        setError(null);
                      }}
                      className={cn(
                        "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                        protocol === option.value
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {isHttp
                    ? "Por dominio, comparte 80/443."
                    : protocol === "tcp"
                      ? "Puerto TCP propio en la VPS."
                      : "Puerto UDP propio en la VPS."}
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Tipo: <span className="font-medium text-foreground">{protocolLabel(protocol)}</span>
              </p>
            )}

            <div className="space-y-2">
              <Label htmlFor="tunnel-name">Nombre</Label>
              <Input
                id="tunnel-name"
                autoFocus
                maxLength={64}
                placeholder="Panel interno"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {isHttp ? (
              <div className="space-y-2">
                <Label htmlFor="tunnel-hostname">Dominio público</Label>
                <Input
                  id="tunnel-hostname"
                  className="font-mono"
                  placeholder="app.midominio.com"
                  value={hostname}
                  onChange={(e) => setHostname(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  DNS-only: apuntá el dominio a la IP de la VPS.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="tunnel-public-port">Puerto público</Label>
                <Input
                  id="tunnel-public-port"
                  className="font-mono"
                  inputMode="numeric"
                  placeholder="Aleatorio (o escribí uno, ej. 1883)"
                  value={publicPort}
                  onChange={(e) =>
                    setPublicPort(e.target.value.replace(/[^\d]/g, ""))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Vacío = aleatorio. También podés ingresar uno permitido.
                </p>
              </div>
            )}

            <div className="grid grid-cols-[1fr_7rem] gap-3">
              <div className="space-y-2">
                <Label htmlFor="tunnel-host">Host destino</Label>
                <Input
                  id="tunnel-host"
                  className="font-mono"
                  placeholder="mi-servicio"
                  value={targetHost}
                  onChange={(e) => setTargetHost(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tunnel-port">Puerto destino</Label>
                <Input
                  id="tunnel-port"
                  className="font-mono"
                  inputMode="numeric"
                  placeholder="8080"
                  value={targetPort}
                  onChange={(e) =>
                    setTargetPort(e.target.value.replace(/[^\d]/g, ""))
                  }
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              El destino se resuelve desde el contenedor del agente.
            </p>
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </p>
            )}
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2Icon className="size-4 animate-spin" />}
              {mode === "create" ? "Crear túnel" : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
