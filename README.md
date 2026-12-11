# Doctor Tracker — Frontend

Next.js 15 (App Router) · Tailwind CSS v4 · Recharts · lucide-react.

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev                  # http://localhost:3000
npm run typecheck && npm run build
```

Routes: `/login`, `/dashboard`, `/doctors`, `/doctors/[id]`, `/patients`.
Design tokens (light/dark) live in `src/app/globals.css`; reusable primitives are in `src/components/ui`.
