import ForgotPasswordForm from "@/components/ForgotPasswordForm";
import { Link } from "lucide-react";

const Page = () => {
  return (
    <>
      <section className="pink_container !min-h-[100px]">
        <h1 className="heading">Forgot Password</h1>
      </section>
      <ForgotPasswordForm />
    </>
  );
};

export default Page;
