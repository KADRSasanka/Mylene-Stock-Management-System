import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";

export default function NoAccessPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="glass w-full max-w-md space-y-5 rounded-3xl p-8 text-center">
        <h1 className="font-heading text-3xl font-semibold">No access yet</h1>
        <p className="text-sm text-muted-foreground">
          Your account has no role assigned, or it has been switched off.
          Please ask the Mylene admin to set it up.
        </p>
        <form action={logout}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </div>
    </main>
  );
}