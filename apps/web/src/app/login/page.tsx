import { JSX } from "react/jsx-runtime";
import { AuthPageComp } from "../components/AuthPage/AuthPage";
import { auth } from "@/auth";
import type { Session } from "next-auth";
import { safeCallback, redirectToLogin } from "@/utils/getCallbackUrl/getCallBackUrl";
type AuthPageProps = {
  searchParams: Promise<{ callbackUrl?: string | string[] }>
};

const AuthPage = async ({ searchParams }: AuthPageProps): Promise<JSX.Element> => {
  const { callbackUrl } = await searchParams;
  const returnTo = safeCallback(typeof callbackUrl === "string" ? callbackUrl : null);
  const session: Session | null = await auth();
  if (session?.user) {
    redirectToLogin("/", { returnTo }); // Redirect authenticated users away from login page
  }

  return <AuthPageComp returnTo={returnTo} />;
};

export default AuthPage;
