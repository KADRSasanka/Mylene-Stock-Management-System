import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAccess } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/permissions";
import { createStaff, setStaffActive, setStaffRole } from "./actions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Notice } from "@/components/ui/notice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  invalid: "Please fill in the name, a valid email and a role.",
  weak: "The password must be at least 8 characters.",
  exists: "Someone with that email already exists.",
  failed: "Could not create the account. Nothing was saved.",
  self: "You can't change your own role or switch yourself off.",
};

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  const me = await requireAccess("staff");
  const { error, created } = await searchParams;

  const staff = await prisma.profile.findMany({
    orderBy: { employeeCode: "asc" },
  });

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Staff"
        description="Create accounts and choose what each person can do."
      />

      {created && (
        <Notice tone="success">
          Account created. Their employee code is{" "}
          <span className="font-semibold">{created}</span>. Give them the code
          and the password you set.
        </Notice>
      )}
      {error && ERRORS[error] && <Notice>{ERRORS[error]}</Notice>}

      <Card>
        <CardHeader>
          <CardTitle>Add Staff Member</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createStaff} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="st-name">Full name</Label>
              <Input id="st-name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="st-email">Email</Label>
              <Input
                id="st-email"
                name="email"
                type="email"
                autoComplete="off"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="st-password">Temporary password</Label>
              <Input
                id="st-password"
                name="password"
                type="text"
                autoComplete="off"
                minLength={8}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="st-role">Role</Label>
              <NativeSelect id="st-role" name="role" defaultValue="CASHIER" required>
                {Object.values(Role).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              The employee code (MLN###) is assigned automatically. If the
              person has no email, use a plus address on one real inbox, such
              as name+mln005@gmail.com.
            </p>
            <Button type="submit" className="sm:col-span-2">
              Create account
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Staff ({staff.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((p) => {
                const isMe = p.id === me.id;
                return (
                  <TableRow key={p.id} className={p.active ? "" : "opacity-60"}>
                    <TableCell className="font-mono text-xs">
                      {p.employeeCode}
                    </TableCell>
                    <TableCell className="font-medium">
                      {p.name}
                      {isMe && (
                        <span className="glass-soft ml-2 rounded-full px-2 py-0.5 text-xs">
                          You
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.email}
                    </TableCell>
                    <TableCell>
                      {isMe ? (
                        ROLE_LABEL[p.role]
                      ) : (
                        <form action={setStaffRole} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={p.id} />
                          <NativeSelect
                            name="role"
                            defaultValue={p.role}
                            aria-label="Role"
                            className="h-9 w-32"
                          >
                            {Object.values(Role).map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABEL[r]}
                              </option>
                            ))}
                          </NativeSelect>
                          <Button type="submit" variant="outline" size="sm">
                            Save
                          </Button>
                        </form>
                      )}
                    </TableCell>
                    <TableCell>
                      {isMe ? (
                        "Active"
                      ) : (
                        <form action={setStaffActive}>
                          <input type="hidden" name="id" value={p.id} />
                          <input
                            type="hidden"
                            name="active"
                            value={String(!p.active)}
                          />
                          <Button type="submit" variant="ghost" size="sm">
                            {p.active ? "Switch off" : "Switch on"}
                          </Button>
                        </form>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}