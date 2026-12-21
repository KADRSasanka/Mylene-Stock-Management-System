import { login } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import Image from "next/image";
import { requireAccess } from "@/lib/auth";

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>;
}) {
    const { error } = await searchParams;

    return (
        <main className="flex flex-1 items-center justify-center px-4 py-12">
            <div className="glass w-full max-w-sm rounded-3xl p-8">
                <div className="mb-8 flex flex-col items-center gap-3 text-center">
                    <Image
                        src="/logo-ring-light.png"
                        alt="Mylene"
                        width={640}
                        height={640}
                        priority
                        className="size-24"
                    />
                    <Image
                        src="/wordmark-light.png"
                        alt=""
                        width={560}
                        height={162}
                        className="h-7 w-auto"
                    />
                    <div className="h-px w-12 bg-primary/50" />
                    <p className="text-xs tracking-[0.25em] text-muted-foreground uppercase">
                        Stock Management System
                    </p>
                </div>

                <form action={login} className="space-y-5">
                    {error && <Notice>Wrong email, employee code or password.</Notice>}

                    <div className="space-y-2">
                        <Label htmlFor="identifier">Email or employee code</Label>
                        <Input
                            id="identifier"
                            name="identifier"
                            type="text"
                            autoComplete="username"
                            placeholder="e.g. MLN002"
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            required
                        />
                    </div>

                    <Button type="submit" size="lg" className="w-full">
                        Sign in
                    </Button>
                </form>
            </div>
        </main>
    );
}
