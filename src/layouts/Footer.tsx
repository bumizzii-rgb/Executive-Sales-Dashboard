export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="text-muted-foreground border-t px-6 py-4 text-xs">
      <p>© {year} Executive Sales Dashboard. All rights reserved.</p>
    </footer>
  );
}
