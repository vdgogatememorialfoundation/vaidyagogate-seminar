import type { AdminModuleMap } from "./types";
import { EVENTS_MODULES } from "./EventsModules";
import { APPLICATIONS_MODULES } from "./ApplicationsModules";
import { CASES_MODULES } from "./CasesModules";
import { PEOPLE_MODULES } from "./PeopleModules";
import { FINANCE_MODULES } from "./FinanceModules";
import { COMMERCE_MODULES } from "./CommerceModules";
import { VIDEOS_MODULES } from "./VideosModules";
import { CERTIFICATES_MODULES } from "./CertificatesModules";
import { COMMS_MODULES } from "./CommsModules";
import { SETTINGSCMS_MODULES } from "./SettingsCmsModules";

export const NATIVE_ADMIN_MODULES: AdminModuleMap = {
  ...EVENTS_MODULES,
  ...APPLICATIONS_MODULES,
  ...CASES_MODULES,
  ...PEOPLE_MODULES,
  ...FINANCE_MODULES,
  ...COMMERCE_MODULES,
  ...VIDEOS_MODULES,
  ...CERTIFICATES_MODULES,
  ...COMMS_MODULES,
  ...SETTINGSCMS_MODULES,
};
