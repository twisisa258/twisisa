// O selo Twisisa Pro: escudo com um T, na cor da marca. Sem texto nem gradientes, para ficar legível a 16 px e
// não depender de ids SVG (funciona mesmo dentro de elementos escondidos, como a gaveta do telemóvel).
export function SeloPlus({ decorativo = false, className }: { decorativo?: boolean; className?: string }) {
  const forma = 'M12 1.6 20.2 4.5v6.3c0 5.1-3.4 8.9-8.2 11.6-4.8-2.7-8.2-6.5-8.2-11.6V4.5z'
  return (
    <svg
      viewBox="0 0 24 24"
      className={['selo-plus', className].filter(Boolean).join(' ')}
      {...(decorativo ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Assinante Twisisa Pro' })}
    >
      <path d={forma} fill="#0F7A4F" />
      <path d="M12 1.6 3.8 4.5v6.3c0 5.1 3.4 8.9 8.2 11.6z" fill="#fff" fillOpacity=".14" />
      <path d={forma} fill="none" stroke="#063D29" strokeWidth=".8" strokeLinejoin="round" />
      <path d="M8 8.4h8M12 8.4v7.4" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" fill="none" />
    </svg>
  )
}
