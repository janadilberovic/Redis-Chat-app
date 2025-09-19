"use client"
import LoginCard from '@/components/ui/auth/LoginCard'
import { useRouter } from 'next/navigation';
import React from 'react'

const page = () => {
const router = useRouter(); 
    
  return (
    <div className='flex h-screen flex-col items-center justify-center p-4 md:px-24 py-32 gap-4 '>
       <div
          className='absolute top-0 z-[-2] h-screen w-screen 
                    bg-[#197789] bg-[radial-gradient(#ae548a_1px,#197789_1px)] 
                      bg-[size:20px_20px]'
    />
   
		<img src='/logo.png'  className="max-w-xs max-h-32 w-auto h-auto" />
		<LoginCard/>
      
   
    </div>
  )
}

export default page
