import React from "react";

interface Props {
  className?: string;
}

export default function PickCarsLogo({ className = "" }: Props) {
  return (
    <div className={`flex items-center gap-3 bg-[#1e3a8a] p-2 rounded-lg ${className}`}>
      <div className="bg-white rounded p-1 flex items-center justify-center" style={{ width: '40px', height: '40px', minWidth: '40px' }}>
        <span className="text-[#1e3a8a] font-black text-2xl tracking-tighter" style={{ textShadow: '1px 0px 0px #0ea5e9, -1px 0px 0px #e11d48' }}>PC</span>
      </div>
      <div className="flex flex-col">
        <div className="flex items-center leading-none">
          <span className="text-white font-black text-2xl tracking-tight">PICK</span>
          <span className="text-[#eab308] font-black text-2xl tracking-tight ml-1.5">CARS</span>
        </div>
        <span className="text-white text-[9px] font-bold tracking-widest mt-0.5 opacity-90">MÁS QUE AUTOS, ENTREGAMOS CONFIANZA.</span>
      </div>
    </div>
  );
}
