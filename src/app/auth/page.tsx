import React from 'react'
import AuthButtons from './callback/AuthButtons'
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server'
import { redirect } from 'next/navigation';
import { User } from '@/db/dummy';
import { redis } from '@/lib/db';



const page = async () => {
  const {isAuthenticated} = getKindeServerSession();
  if(await isAuthenticated()) return redirect('/') 

  
  return (
    <div className="flex flex-col items-cneter bg-[#197789] ">
       
        <div  className="flex flex-col items-center justify-center h-screen space-y-4 ">
        
        <img src="/logo.png" alt=""/>
        <div  className="flex flex-row items-center justify-center space-x-4  ">
           <AuthButtons/>
      
        </div>
        

        </div>
   
    
    </div>
  )
  
}

export default page
