export function Header() {
  return (
    <header className="border-b border-border/40 bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-lg">🌍</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">City Explorer</h1>
              <p className="text-xs text-muted-foreground">Powered by Lamatic AI</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
