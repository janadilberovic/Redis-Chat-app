"use client";
import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../card'
import { Input } from '../input'
import { Label } from '../label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select'
import { Button } from '../button'
import { useRouter } from 'next/navigation'

const RegisterCard = () => {
  const router = useRouter();
  const [name, setName] = useState("");
  const [prezime, setPrezime] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(""); 
  const handleRegister = async () => {
    const user = { ime: name, prezime: prezime, email: email, password: password };

    try {
      const response = await fetch("http://localhost:5185/api/User/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(user),
      });

      if (response.ok) {
        // Ako je registracija uspešna, preusmeri korisnika ili prikaži poruku
        router.push("/auth/login");  // ili neka druga stranica
      } else {
        // Obradi grešku
        const errorData = await response.json();
        setError(errorData.message || "Došlo je do greške!");
      }
    } catch (error) {
      setError("Došlo je do greške pri komunikaciji sa serverom");
    }
  };

  return (
    <div>
       <Card className="w-[350px]">
      <CardHeader>
        <CardTitle>Registrujte se</CardTitle>
        <CardDescription>Napravite nalog uz samo jedan klik.</CardDescription>
      </CardHeader>
      <CardContent>
        <form>
          <div className="grid w-full items-center gap-4">
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="name">Ime</Label>
              <Input id="name" placeholder="Vase ime" value={name}
                  onChange={(e) => setName(e.target.value)}/>
            </div>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="prezime">Prezime</Label>
              <Input id="prezime" placeholder="Vase prezime" value={prezime}
                  onChange={(e) => setPrezime(e.target.value)} />
            </div>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" placeholder="Email" value={email}
                  onChange={(e) => setEmail(e.target.value)}/>
            </div>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="lozinka">Lozinka</Label>
              <Input id="password" placeholder="Password" type="password" value={password}
                  onChange={(e) => setPassword(e.target.value)}/>
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="darkblue" onClick={()=>{
				 router.push('/auth')
			  }}>Cancel</Button>
        <Button variant="pink" onClick={handleRegister}>Registruj se</Button>
      </CardFooter>
    </Card>
    </div>
  )
}

export default RegisterCard
