import type { ComponentType } from "react";
import type { PortalUser } from "../../PortalAuthHelper";

export interface AdminModuleProps {
  tab: string;
  user: PortalUser;
  seminars: any[];
  applications: any[];
  orders: any[];
  onRefreshCore: () => void;
  onToast: (msg: string) => void;
}

export type AdminModuleMap = Record<string, ComponentType<AdminModuleProps>>;
