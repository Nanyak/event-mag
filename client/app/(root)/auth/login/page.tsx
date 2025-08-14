import Login from "@/components/LoginForm";
import { Button } from "@/components/ui/button";
import Link from "next/link";
const Page = () => {
  return (
    <>
      <section className="pink_container !min-h-[100px]">
        <h1 className="heading"> Login </h1>
      </section>
      <Login></Login>
    </>
  );
};
export default Page;
