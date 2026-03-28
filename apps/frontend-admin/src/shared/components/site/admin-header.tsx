import Link from "next/link";

export function AdminHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="font-semibold">
          Clínica Massoterapeuta — Painel
        </Link>
        <nav className="flex items-center gap-4 text-sm text-muted-foreground">
          <Link href="/login" className="hover:text-foreground">
            Login
          </Link>
        </nav>
      </div>
    </header>
  );
}

