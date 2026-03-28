import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <div>© {new Date().getFullYear()} Clínica Massoterapeuta</div>
        <div className="flex gap-4">
          <Link href="/politicas" className="hover:text-foreground">
            Políticas
          </Link>
          <Link href="/sobre" className="hover:text-foreground">
            Sobre
          </Link>
        </div>
      </div>
    </footer>
  );
}

