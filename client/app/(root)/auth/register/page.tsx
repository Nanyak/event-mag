import Header from "@/components/Header";
import Register from "@/components/RegisterForm";
import { Button } from "@/components/ui/button";
import Link from "next/link";
const Page = () => {
  return (
    <>
      <>
        <section className="pink_container !min-h-[100px]">
          <h1 className="heading"> Register </h1>
        </section>
      </>
      <Register></Register>
      <section className="max-w-2xl mx-auto bg-white my-10 space-y-8 px-6 text-center">
        <Link href="/auth/login">
          <span>Already have an account?</span>
        </Link>
      </section>
    </>
  );
};
export default Page;
