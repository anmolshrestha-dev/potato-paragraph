import { SiteFooter, SiteHeader } from "@/app/_components/site-chrome";

export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
