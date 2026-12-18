"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, MoreHorizontal, Pencil, Power, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import type { RoleCode } from "@/generated/prisma/enums";
import type { ActionResult } from "@/lib/action-result";
import { ALL_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import {
  createUserSchema,
  passwordSchema,
  updateUserSchema,
  type CreateUserInput,
  type UpdateUserInput,
} from "@/schemas/user";
import {
  createUserAction,
  resetUserPasswordAction,
  setUserActiveAction,
  setUserRolesAction,
  updateUserAction,
} from "@/server/actions/user-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface UserRow {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  roles: RoleCode[];
  createdAt: string;
}

type DialogState =
  | { kind: "create" }
  | { kind: "edit"; user: UserRow }
  | { kind: "roles"; user: UserRow }
  | { kind: "password"; user: UserRow }
  | { kind: "toggle"; user: UserRow }
  | null;

/** Affiche le résultat d'une action (toast) et renvoie true si succès. */
function report(res: ActionResult<unknown>): boolean {
  if (res.ok) {
    if (res.message) toast.success(res.message);
    return true;
  }
  toast.error(res.error.message, { description: res.error.hint });
  return false;
}

export function UsersManager({
  users,
  currentUserId,
  openCreate,
}: {
  users: UserRow[];
  currentUserId: string;
  openCreate: boolean;
}) {
  const router = useRouter();
  const [dialog, setDialog] = React.useState<DialogState>(openCreate ? { kind: "create" } : null);
  const close = () => {
    setDialog(null);
    if (openCreate) router.replace("/parametres/utilisateurs");
  };

  // Raccourci « N » : nouvel utilisateur (hors saisie dans un champ).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "n" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setDialog({ kind: "create" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {users.length} utilisateur{users.length > 1 ? "s" : ""} · {users.filter((u) => u.isActive).length}{" "}
          actif
          {users.filter((u) => u.isActive).length > 1 ? "s" : ""}
        </p>
        <Button onClick={() => setDialog({ kind: "create" })} data-tour="create-user">
          <UserPlus /> Nouvel utilisateur
          <kbd className="ml-1 rounded bg-primary-foreground/20 px-1 font-mono text-[10px]">N</kbd>
        </Button>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Rôles</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="hidden md:table-cell">Créé le</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id} className={u.isActive ? undefined : "opacity-60"}>
                <TableCell>
                  <p className="font-medium">
                    {u.name}{" "}
                    {u.id === currentUserId && <span className="text-xs text-muted-foreground">(vous)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {u.roles.map((r) => (
                      <Badge key={r} variant="secondary">
                        {ROLE_LABELS[r]}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell>
                  {u.isActive ? (
                    <Badge variant="success">Actif</Badge>
                  ) : (
                    <Badge variant="outline">Désactivé</Badge>
                  )}
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {formatDate(u.createdAt)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Actions pour ${u.name}`}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setDialog({ kind: "edit", user: u })}>
                        <Pencil /> Modifier le nom ou l&apos;email
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDialog({ kind: "roles", user: u })}>
                        <ShieldCheck /> Modifier les rôles
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDialog({ kind: "password", user: u })}>
                        <KeyRound /> Réinitialiser le mot de passe
                      </DropdownMenuItem>
                      {u.id !== currentUserId && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={() => setDialog({ kind: "toggle", user: u })}>
                            <Power /> {u.isActive ? "Désactiver le compte" : "Réactiver le compte"}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          {dialog?.kind === "create" && <CreateUserDialog onDone={close} />}
          {dialog?.kind === "edit" && <EditUserDialog user={dialog.user} onDone={close} />}
          {dialog?.kind === "roles" && <RolesDialog user={dialog.user} onDone={close} />}
          {dialog?.kind === "password" && <PasswordDialog user={dialog.user} onDone={close} />}
          {dialog?.kind === "toggle" && <ToggleDialog user={dialog.user} onDone={close} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RolePicker({
  value,
  onChange,
  error,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  error?: string;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-medium">Rôles</legend>
      {ALL_ROLES.map((r) => {
        const id = `role-${r}`;
        return (
          <label
            key={r}
            htmlFor={id}
            className="flex cursor-pointer items-start gap-3 rounded-md border p-2.5 hover:bg-accent"
          >
            <Checkbox
              id={id}
              checked={value.includes(r)}
              onCheckedChange={(c) => onChange(c === true ? [...value, r] : value.filter((x) => x !== r))}
              className="mt-0.5"
            />
            <span>
              <span className="block text-sm font-medium">{ROLE_LABELS[r]}</span>
              <span className="block text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[r]}</span>
            </span>
          </label>
        );
      })}
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function CreateUserDialog({ onDone }: { onDone: () => void }) {
  const form = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: "", email: "", password: "", roles: [] },
  });
  const { errors, isSubmitting } = form.formState;
  const roles = useWatch({ control: form.control, name: "roles" });

  const onSubmit = form.handleSubmit(async (values) => {
    const res = await createUserAction(values);
    if (!res.ok) {
      for (const [f, m] of Object.entries(res.error.fieldErrors ?? {}))
        form.setError(f as FieldPath<CreateUserInput>, { message: m });
    }
    if (report(res)) onDone();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Nouvel utilisateur</DialogTitle>
        <DialogDescription>
          La personne pourra se connecter immédiatement avec ces identifiants.
        </DialogDescription>
      </DialogHeader>
      <FormField id="name" label="Nom complet" error={errors.name?.message}>
        <Input id="name" autoFocus aria-invalid={!!errors.name} {...form.register("name")} />
      </FormField>
      <FormField id="email" label="Email" error={errors.email?.message}>
        <Input id="email" type="email" aria-invalid={!!errors.email} {...form.register("email")} />
      </FormField>
      <FormField
        id="password"
        label="Mot de passe provisoire"
        error={errors.password?.message}
        description="8 caractères minimum. La personne pourra le changer depuis son profil."
      >
        <Input
          id="password"
          type="text"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          {...form.register("password")}
        />
      </FormField>
      <RolePicker
        value={roles}
        onChange={(v) => form.setValue("roles", v, { shouldValidate: form.formState.isSubmitted })}
        error={errors.roles?.message}
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Annuler
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Création…" : "Créer l'utilisateur"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function EditUserDialog({ user, onDone }: { user: UserRow; onDone: () => void }) {
  const form = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { name: user.name, email: user.email },
  });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (values) => {
    const res = await updateUserAction(user.id, values);
    if (!res.ok) {
      for (const [f, m] of Object.entries(res.error.fieldErrors ?? {}))
        form.setError(f as FieldPath<UpdateUserInput>, { message: m });
    }
    if (report(res)) onDone();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Modifier {user.name}</DialogTitle>
      </DialogHeader>
      <FormField id="edit-name" label="Nom complet" error={errors.name?.message}>
        <Input id="edit-name" aria-invalid={!!errors.name} {...form.register("name")} />
      </FormField>
      <FormField
        id="edit-email"
        label="Email"
        error={errors.email?.message}
        description="C'est aussi l'identifiant de connexion."
      >
        <Input id="edit-email" type="email" aria-invalid={!!errors.email} {...form.register("email")} />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Annuler
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Enregistrer
        </Button>
      </DialogFooter>
    </form>
  );
}

function RolesDialog({ user, onDone }: { user: UserRow; onDone: () => void }) {
  const [roles, setRoles] = React.useState<string[]>(user.roles);
  const [error, setError] = React.useState<string>();
  const [pending, start] = React.useTransition();
  const save = () =>
    start(async () => {
      if (roles.length === 0) {
        setError("Choisissez au moins un rôle.");
        return;
      }
      if (report(await setUserRolesAction(user.id, roles))) onDone();
    });
  return (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Rôles de {user.name}</DialogTitle>
        <DialogDescription>La personne sera prévenue par une notification.</DialogDescription>
      </DialogHeader>
      <RolePicker
        value={roles}
        onChange={(v) => {
          setRoles(v);
          setError(undefined);
        }}
        error={error}
      />
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Annuler
        </Button>
        <Button onClick={save} disabled={pending}>
          Enregistrer les rôles
        </Button>
      </DialogFooter>
    </div>
  );
}

function PasswordDialog({ user, onDone }: { user: UserRow; onDone: () => void }) {
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [pending, start] = React.useTransition();
  const save = () =>
    start(async () => {
      const parsed = passwordSchema.safeParse(password);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message);
        return;
      }
      if (report(await resetUserPasswordAction(user.id, password))) onDone();
    });
  return (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Réinitialiser le mot de passe</DialogTitle>
        <DialogDescription>
          {user.name} sera déconnecté(e) de toutes ses sessions et prévenu(e) par une notification.
        </DialogDescription>
      </DialogHeader>
      <FormField id="new-password" label="Nouveau mot de passe" error={error}>
        <Input
          id="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(undefined);
          }}
          autoFocus
          aria-invalid={!!error}
        />
      </FormField>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Annuler
        </Button>
        <Button onClick={save} disabled={pending}>
          Réinitialiser
        </Button>
      </DialogFooter>
    </div>
  );
}

function ToggleDialog({ user, onDone }: { user: UserRow; onDone: () => void }) {
  const [pending, start] = React.useTransition();
  const activate = !user.isActive;
  const save = () =>
    start(async () => {
      if (report(await setUserActiveAction(user.id, activate))) onDone();
    });
  return (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogTitle>
          {activate ? "Réactiver" : "Désactiver"} le compte de {user.name} ?
        </DialogTitle>
        <DialogDescription>
          {activate
            ? "La personne pourra de nouveau se connecter avec son mot de passe actuel."
            : "La personne sera déconnectée immédiatement et ne pourra plus se connecter. Son historique (documents, journal d'audit) est conservé."}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Annuler
        </Button>
        <Button variant={activate ? "default" : "destructive"} onClick={save} disabled={pending}>
          {activate ? "Réactiver" : "Désactiver"}
        </Button>
      </DialogFooter>
    </div>
  );
}
