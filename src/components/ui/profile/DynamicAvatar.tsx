import React from "react";
import Avatar from "@mui/material/Avatar";

const colors = ["#226f7d", "#23295a", "#b15487", "#b791c9", "#f6867a"];

interface DynamicAvatarProps{
    name:string;
    idx:number;
}
const DynamicAvatar = ({ name, idx }:DynamicAvatarProps) => {
  // Izračunaj boju na osnovu idx
  const bgColor = colors[idx % colors.length];

  return (
    <Avatar sx={{ bgcolor: bgColor }}>
      {name[0].toUpperCase()}
    </Avatar>
  );
};



export default DynamicAvatar;
