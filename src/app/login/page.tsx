import LoginForm from "@/components/Forms/LoginForm/LoginForm";
import Heading from "@/components/Heading/Heading";

export default function Page() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      
      {/* Soft background accents */}
      <div className="pointer-events-none absolute inset-0 flex justify-center">
        <div className="mt-[-140px] h-[420px] w-[420px] rounded-full bg-indigo-200/40 blur-3xl" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md">
          
          {/* Card */}
          <div className="rounded-3xl border border-slate-200/70 bg-white/80 px-8 py-10 backdrop-blur shadow-[0_20px_40px_-20px_rgba(0,0,0,0.15)]">
            
            {/* Brand */}
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-sm font-semibold text-white shadow">
                FC
              </div>

              <Heading text="FIN Control" />
              <p className="mt-1 text-sm text-slate-500">
                Управление бизнес-финансами
              </p>
            </div>

            {/* Welcome */}
            <div className="mb-6 text-center">
              <h2 className="text-[22px] font-medium tracking-tight text-slate-900">
                Вход в систему
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Используйте рабочую почту
              </p>
            </div>

            <LoginForm />

            {/* Footer */}
            <div className="mt-8 text-center text-xs text-slate-400">
              FIN Control · Business Platform
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
