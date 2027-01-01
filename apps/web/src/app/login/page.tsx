import { JSX } from "react/jsx-runtime";
import { AuthPageComp } from "../components/AuthPage/AuthPage";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import { safeCallback } from "@/utils/getCallbackUrl/getCallBackUrl";
type AuthPageProps = {
  searchParams: Promise<{ callbackUrl?: string | string[] }>
};

const AuthPage = async ({ searchParams }: AuthPageProps): Promise<JSX.Element> => {
  const { callbackUrl } = await searchParams;
  const returnTo = safeCallback(typeof callbackUrl === "string" ? callbackUrl : null);
  const session: Session | null = await auth();
  if (session?.user) {
    redirect(returnTo); //Explicit redirect the user to the homepage
  }

  return <AuthPageComp returnTo={returnTo} />;
};

export default AuthPage;
