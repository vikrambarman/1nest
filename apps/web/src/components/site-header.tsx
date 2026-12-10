import { getCurrentUser } from "@/lib/auth";
import { SiteHeaderNav } from "@/components/site-header-nav";

export async function SiteHeader() {
  let user = null;

  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  return (
    <SiteHeaderNav
      user={
        user
          ? {
              id: user.id,
              name: user.name,
              phone: user.phone,
            }
          : null
      }
    />
  );
}

export default SiteHeader;