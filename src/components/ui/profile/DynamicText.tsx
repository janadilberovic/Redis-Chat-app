import React from "react";

const colors = ["text-[#226f7d]", "text-[#23295a]", "text-[#b15487]", "text-[#b791c9]", "text-[#f6867a]"];
interface DynamicTextProps{
    text:string;
    idx:number;
}
const DynamicText = ({ text, idx }:DynamicTextProps) => {
  // Izračunaj klasu boje na osnovu idx
  const textColorClass = colors[idx % colors.length];

  return <p className={`font-bold ${textColorClass}`}>{text}</p>;
};
export default DynamicText;