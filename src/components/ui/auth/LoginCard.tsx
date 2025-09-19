"use client"
import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../card'
import { Input } from '../input'
import { Label } from '../label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select'
import { Button } from '../button'
import { useRouter } from 'next/navigation'

const LoginCard = () => {
  const router = useRouter(); 
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(""); 

  const handleLogin = async () => {
    const loginData = { email, password };

    try {
      const response = await fetch("http://localhost:5185/api/User/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loginData),
      });

      if (response.ok) {
        const jwt = await response.text(); 
        console.log("JWT token sačuvan iz fetch zahteva:", jwt);
        // cuvam token
        localStorage.setItem("jwt", jwt);
       
        const token = localStorage.getItem("jwt");
        console.log("JWT token sačuvan:", token);
        
        router.push("/");
      } else {
        const errorMessage = await response.text(); 
        setError(errorMessage || "Došlo je do greške prilikom prijave.");
      }
    } catch (error) {
      setError("Došlo je do greške pri komunikaciji sa serverom.");
    }
  };
  return (
    <div>
       <Card className="w-[350px]">
      <CardHeader>
        <CardTitle>Prijavite se</CardTitle>
        <CardDescription>Drago nam je da ste se vratili.</CardDescription>
      </CardHeader>
      <CardContent>
        <form>
          <div className="grid w-full items-center gap-4">
           
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="email" >Email</Label>
              <Input id="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}/>
            </div>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="lozinka">Lozinka</Label>
              <Input id="password" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}/>
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="darkblue" onClick={()=>{
				 router.push('/auth')
			  }}>Cancel</Button>
        <Button variant="pink" onClick={handleLogin}>Prijavi se</Button>
      </CardFooter>
    </Card>
    </div>
  )
}

export default LoginCard
