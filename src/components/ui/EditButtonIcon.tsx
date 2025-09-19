import { ListItemIcon, ListItemText } from "@mui/material";
import React from "react";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DynamicText from "./profile/DynamicText";
import { Button } from "./button";

const EditButtonIcon = () => {
  return (
    <Button className="flex items-center gap-2" variant="outline">
      <EditOutlinedIcon fontSize="small" sx={{ color: "#b791c9" }} />
      <span className="text-sm text-[#23295a]">Izmeni</span>
    </Button>
  );
};

export default EditButtonIcon;
