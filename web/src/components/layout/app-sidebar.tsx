"use client";
// Owner WP: P1-13
/**
 * The app sidebar: legacy sidebar menu (sections, order, icons). Collapsible to icons on desktop
 * (≥ 1024 px, Ctrl/Cmd+B), a drawer below. The master-data sub-menu opens when one of its pages is
 * active, like legacy.
 */
import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

import iconSvg from "../../../public/img/icon.svg";
import logoSvg from "../../../public/img/logo.svg";

import { NavIcon } from "./nav-icons";
import { isActiveLink, type Navigation, type NavLink } from "./navigation";

function SidebarLink({ link, pathname }: { link: NavLink; pathname: string }) {
  const { setOpenMobile } = useSidebar();
  const active = isActiveLink(link, pathname);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={link.label}>
        <Link
          href={link.href}
          aria-current={active ? "page" : undefined}
          onClick={() => setOpenMobile(false)}
        >
          <NavIcon name={link.icon} />
          <span>{link.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AppSidebar({ navigation }: { navigation: Navigation }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const { masterData } = navigation;
  const masterActive = masterData.children.some((child) => isActiveLink(child, pathname));

  return (
    <Sidebar collapsible="icon">
      <nav aria-label="Main navigation" className="flex min-h-0 flex-1 flex-col">
        <SidebarHeader>
          <Link
            href="/"
            className="flex h-10 items-center rounded-md px-2 group-data-[collapsible=icon]:px-0 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
            aria-label="Grocy home"
          >
            <Image
              src={logoSvg}
              alt="Grocy"
              width={114}
              height={30}
              priority
              className="group-data-[collapsible=icon]:hidden dark:brightness-150"
            />
            <Image
              src={iconSvg}
              alt=""
              width={24}
              height={24}
              className="hidden group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:block"
            />
          </Link>
        </SidebarHeader>
        <SidebarContent>
          {navigation.sections.map((section) => (
            <SidebarGroup key={section.id}>
              <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {section.items.map((link) => (
                    <SidebarLink key={link.href} link={link} pathname={pathname} />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <Collapsible
                  asChild
                  defaultOpen={masterActive}
                  className="group/collapsible"
                  key={masterActive ? "open" : "closed"}
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton tooltip={masterData.label} isActive={masterActive}>
                        <NavIcon name={masterData.icon} />
                        <span>{masterData.label}</span>
                        <ChevronRight
                          aria-hidden="true"
                          className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 rtl:rotate-180"
                        />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {masterData.children.map((child) => {
                          const active = isActiveLink(child, pathname);
                          return (
                            <SidebarMenuSubItem key={child.href}>
                              <SidebarMenuSubButton asChild isActive={active}>
                                <Link
                                  href={child.href}
                                  aria-current={active ? "page" : undefined}
                                  onClick={() => setOpenMobile(false)}
                                >
                                  <span>{child.label}</span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </nav>
      <SidebarRail />
    </Sidebar>
  );
}
