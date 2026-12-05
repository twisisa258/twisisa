import Link from 'next/link'
import { MODO_UI } from '@/components/simulador/modos'
import { MODE_META, type AttemptMode } from '@/lib/simulator-shared'

// O mesmo seletor de modos no Início e no Simulador: ícone e nome ao centro. Só a Prática leva a etiqueta «Popular».
const CORES: Record<AttemptMode, string> = {
  pratica: 'bg-[#d9ede1] text-[#0f5236]',
  rapido: 'bg-[#fff0e3] text-[#7c2d0c]',
  simulado: 'bg-[#fff4d4] text-[#7c3a06]',
  revisao: 'bg-[#e9e6fd] text-[#201650] [&_svg]:text-[#3a2aa0]',
}

export function ModeTiles({ modes }: { modes: AttemptMode[] }) {
  if (modes.length === 0) return null
  return (
    <ul className="rounded-[22px] border border-[#E2E6DF] bg-white px-[9px] pt-[9px]">
      {modes.map((mode) => {
        const Icon = MODO_UI[mode].icon
        return (
          <li key={mode} className="pb-[10px]">
            <Link href={`/aluno/simulador?m=${mode}`} className={`relative flex h-[100px] flex-col items-center justify-center gap-2 rounded-[18px] text-center no-underline transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca ${CORES[mode]}`}>
              {mode === 'pratica' && <span className="absolute right-2.5 top-2.5 rounded-full bg-[#0f5236] px-2.5 py-0.5 text-[11px] font-bold text-white">Popular</span>}
              <Icon size={34} aria-hidden="true" />
              <span className="text-[17px] font-bold leading-5">{MODE_META[mode].label}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
