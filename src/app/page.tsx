
import LoginCard from "@/components/ui/auth/LoginCard";
import RegisterCard from "@/components/ui/auth/RegisterCard";
import ChatLayout from "@/components/ui/chat/ChatLayout";
import { User } from "@/db/dummy";
import { redis } from "@/lib/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { cookies } from "next/dist/server/request/cookies";
import Image from "next/image";
import { redirect } from "next/navigation";
import{useSelectedUser} from "@/store/useSelectedUser";

export default  async function Home() {


  
  //if(!(await isAuthenticated())) return redirect('/') 
  //const users= await getUsers()

  const layout = (await (cookies())).get("react-resizable-panels:layout");
  const defaultLayout= layout ? JSON.parse(layout.value) : undefined;
 // const {isAuthenticated} = getKindeServerSession();

  return (
   <main className='flex h-screen flex-col items-center justify-center p-4 md:px-24 py-32 gap-4 '>




    {/*tackacsta pozadina*/}
    <div
          className='absolute top-0 z-[-2] h-screen w-screen 
                    bg-[#197789] bg-[radial-gradient(#ae548a_1px,#197789_1px)] 
                      bg-[size:20px_20px]'
    />
    <div className="z-10 border rounded-lg max-w-5xl w-full min-h-[85vh] text-sm lg:flex  bg-[#197789]"
       >
		
		<ChatLayout defaultLayout={defaultLayout} />
		
      
    </div>
   </main>
  );
}
