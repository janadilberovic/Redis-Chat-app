import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User } from "@/db/dummy";
import { Avatar } from "../avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../tooltip";
import { useSelectedUser } from "@/store/useSelectedUser";

interface editProfileCardProps {
  currUser: User | null;
  setCurrUser: React.Dispatch<React.SetStateAction<User | null>>;
}
const EditProfileCard = ({ currUser, setCurrUser }: editProfileCardProps) => {
  const [ime, setIme] = useState<string>(currUser?.ime ?? "");
  const [prezime, setPrezime] = useState<string>(currUser?.prezime ?? "");
  const [password, setPassword] = useState<string>(currUser?.password ?? "");
  const { selectedUser, setSelectedUser } = useSelectedUser();

  useEffect(() => {
    setIme(currUser?.ime ?? "");
    setPrezime(currUser?.prezime ?? "");
    setPassword(currUser?.password ?? "");
  }, [currUser?.ime, currUser?.prezime, currUser?.password]);

  const handleChangeProfile = async () => {
    try {
      const token = localStorage.getItem("jwt");
      if (!token) {
        console.error("JWT token nije pronađen.");
        return;
      }
      const data: Partial<User> = {};
      if (ime !== undefined) data.ime = ime;
      if (prezime !== undefined) data.prezime = prezime;
      if (password !== undefined) data.password = password;
      const response = await fetch(
        `http://localhost:5185/api/User/update/${currUser?.userId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, // Dodaj token u zaglavlje
          },
          body: JSON.stringify(data),
        }
      );
      if (response.ok) {
        postMessage("Promene su uspešno sačuvane!");
        setSelectedUser({
          ...currUser!,
          ime: ime,
          prezime: prezime,
          password: password,
        });
      }
    } catch (error) {
      console.error("Došlo je do greške:", error);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost">
          <TooltipProvider>
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <p className="font-bold text-[#b15487]">
                  {currUser?.ime + " " + currUser?.prezime}
                </p>
              </TooltipTrigger>
              <TooltipContent side="top" className="flex items-center gap-4">
                Izmenite profil
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Izmenite profil</DialogTitle>
          <DialogDescription>
            Napravite osnovne promene o vasem profilu.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Ime
            </Label>
            <Input
              id="name"
              value={ime}
              className="col-span-3"
              onChange={(e) => setIme(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="username" className="text-right">
              Prezime
            </Label>
            <Input
              id="username"
              value={prezime}
              className="col-span-3"
              onChange={(e) => setPrezime(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="password" className="text-right">
              Lozinka
            </Label>
            <Input
              id="username"
              value={password}
              className="col-span-3"
              type="password"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="submit" onClick={handleChangeProfile}>
              Sacuvajte promene
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileCard;
